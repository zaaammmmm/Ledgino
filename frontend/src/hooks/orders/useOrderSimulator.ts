import { useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import {
  SIMULATOR_PRESETS,
  type SimulatorPresetKind,
} from '@/data/simulatorPresets'
import { apiFetch } from '@/lib/http'
import { DEFAULT_UMKM_PROFILE, loadUmkmProfile } from '@/lib/umkmProfile'
import type {
  IncomingWebhookResponse,
  NormalizedIncomingMessage,
} from '@/types/api'

const MAX_MESSAGE_CHARS = 1000
const MAX_IMAGE_DIM = 768
const MAX_COMPRESSED_BYTES = 250 * 1024

export interface SimulatorChatMessage {
  id: string
  role: 'buyer' | 'system' | 'notice'
  senderName: string
  senderPhone?: string
  text: string
  receiptDataUrl?: string | null
  time: string
  tone?: 'info' | 'error'
}

interface UseOrderSimulatorOptions {
  isMockMode: boolean
  onSuccessRefresh: () => void
}

function currentTimeLabel(): string {
  return new Date().toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  })
}

function createInitialBuyerBubble(kind: SimulatorPresetKind): SimulatorChatMessage {
  const preset = SIMULATOR_PRESETS[kind]
  return {
    id: `buyer-${kind}-${Date.now()}`,
    role: 'buyer',
    senderName: preset.senderName,
    senderPhone: preset.senderPhone,
    text: preset.buyerMessage,
    time: currentTimeLabel(),
  }
}

function estimateDataUrlBytes(dataUrl: string): number {
  const commaIdx = dataUrl.indexOf(',')
  const base64 = commaIdx === -1 ? dataUrl : dataUrl.slice(commaIdx + 1)
  return Math.ceil((base64.length * 3) / 4)
}

async function compressReceiptToJpeg(file: File): Promise<string> {
  const objectUrl = URL.createObjectURL(file)
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image()
      el.onload = () => resolve(el)
      el.onerror = () => reject(new Error('File gambar tidak bisa dibaca.'))
      el.src = objectUrl
    })

    const maxSide = Math.max(img.naturalWidth, img.naturalHeight, 1)
    const scale = maxSide > MAX_IMAGE_DIM ? MAX_IMAGE_DIM / maxSide : 1
    const targetW = Math.max(1, Math.round(img.naturalWidth * scale))
    const targetH = Math.max(1, Math.round(img.naturalHeight * scale))

    const canvas = document.createElement('canvas')
    canvas.width = targetW
    canvas.height = targetH
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Browser tidak mendukung kompresi gambar struk.')
    ctx.fillStyle = '#FFFFFF'
    ctx.fillRect(0, 0, targetW, targetH)
    ctx.drawImage(img, 0, 0, targetW, targetH)

    for (const quality of [0.82, 0.7, 0.56, 0.42]) {
      const dataUrl = canvas.toDataURL('image/jpeg', quality)
      if (estimateDataUrlBytes(dataUrl) <= MAX_COMPRESSED_BYTES) return dataUrl
    }
    throw new Error('Ukuran gambar struk melebihi batas 250 KB setelah dikompresi.')
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}

export function useOrderSimulator({
  isMockMode,
  onSuccessRefresh,
}: UseOrderSimulatorOptions) {
  const initial = SIMULATOR_PRESETS.VALID
  const [senderDisplayName, setSenderDisplayName] = useState(initial.senderName)
  const [senderPhone, setSenderPhone] = useState(initial.senderPhone)
  const [buyerScenarioText, setBuyerScenarioText] = useState(initial.buyerMessage)
  const [messageText, setMessageText] = useState(initial.sampleReply)
  const [receiptDataUrl, setReceiptDataUrl] = useState<string | null>(null)
  const [receiptFileName, setReceiptFileName] = useState<string | null>(null)
  const [isCompressingReceipt, setIsCompressingReceipt] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [chatMessages, setChatMessages] = useState<SimulatorChatMessage[]>(() => [
    createInitialBuyerBubble('VALID'),
  ])
  const [formFeedback, setFormFeedback] = useState<{
    type: 'success' | 'error'
    text: string
  } | null>(null)

  function applySimulatorPreset(kind: SimulatorPresetKind) {
    const preset = SIMULATOR_PRESETS[kind]
    setFormFeedback(null)
    setSenderDisplayName(preset.senderName)
    setSenderPhone(preset.senderPhone)
    setBuyerScenarioText(preset.buyerMessage)
    setMessageText(preset.sampleReply)
    setChatMessages([createInitialBuyerBubble(kind)])
  }

  async function handleReceiptFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return

    if (!file.type.startsWith('image/')) {
      setFormFeedback({
        type: 'error',
        text: 'Format berkas harus berupa gambar (JPG, PNG, atau WebP).',
      })
      return
    }

    setIsCompressingReceipt(true)
    setFormFeedback(null)
    try {
      const compressed = await compressReceiptToJpeg(file)
      setReceiptDataUrl(compressed)
      setReceiptFileName(file.name)
    } catch (err) {
      setFormFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal memproses gambar struk.',
      })
    } finally {
      setIsCompressingReceipt(false)
    }
  }

  function clearReceipt() {
    setReceiptDataUrl(null)
    setReceiptFileName(null)
  }

  async function handleSubmitTestOrder(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (isSubmitting || isCompressingReceipt) return

    const cleanName = senderDisplayName.trim()
    const cleanPhone = senderPhone.trim()
    const cleanReply = messageText.trim()

    if (!cleanName || !cleanPhone || !cleanReply) {
      setFormFeedback({
        type: 'error',
        text: 'Nama pembeli, nomor WhatsApp, dan balasan wajib diisi.',
      })
      return
    }
    if (cleanReply.length > MAX_MESSAGE_CHARS) {
      setFormFeedback({
        type: 'error',
        text: `Panjang pesan maksimal ${MAX_MESSAGE_CHARS} karakter.`,
      })
      return
    }

    setIsSubmitting(true)
    setFormFeedback(null)
    const sentTime = currentTimeLabel()
    const sentReceipt = receiptDataUrl
    const ownerName =
      loadUmkmProfile()?.businessName ?? DEFAULT_UMKM_PROFILE.businessName

    if (isMockMode) {
      setChatMessages((prev) => [
        ...prev,
        {
          id: `owner-${Date.now()}`,
          role: 'system',
          senderName: ownerName,
          text: cleanReply,
          receiptDataUrl: sentReceipt,
          time: sentTime,
          tone: 'info',
        },
        {
          id: `notice-${Date.now() + 1}`,
          role: 'notice',
          senderName: 'Sistem',
          text: 'Simulasi lokal (Mode Data Contoh). Pesan tidak dikirim ke server.',
          time: sentTime,
        },
      ])
      setMessageText('')
      clearReceipt()
      setIsSubmitting(false)
      return
    }

    const payload: NormalizedIncomingMessage = {
      source_channel: 'WEB_SIMULATOR',
      external_message_id: `sim-${Date.now()}`,
      sender_phone: cleanPhone,
      sender_display_name: cleanName,
      message_text: buyerScenarioText,
      receipt_image_base64: sentReceipt,
    }

    try {
      await apiFetch<IncomingWebhookResponse>('/api/webhooks/incoming', {
        method: 'POST',
        body: JSON.stringify(payload),
      })
      setChatMessages((prev) => [
        ...prev,
        {
          id: `owner-${Date.now()}`,
          role: 'system',
          senderName: ownerName,
          text: cleanReply,
          receiptDataUrl: sentReceipt,
          time: sentTime,
          tone: 'info',
        },
        {
          id: `notice-${Date.now() + 1}`,
          role: 'notice',
          senderName: 'Sistem',
          text: 'Terkirim ke Inbox Agen. Buka Beranda lalu klik Jalankan Agen untuk memproses.',
          time: sentTime,
        },
      ])
      setMessageText('')
      clearReceipt()
      onSuccessRefresh()
    } catch (err) {
      const errText =
        err instanceof Error
          ? `Gagal mengirim pesan uji: ${err.message}`
          : 'Gagal mengirim pesan uji.'
      setChatMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'system',
          senderName: ownerName,
          text: errText,
          time: sentTime,
          tone: 'error',
        },
      ])
      setFormFeedback({ type: 'error', text: errText })
    } finally {
      setIsSubmitting(false)
    }
  }

  return {
    senderDisplayName,
    setSenderDisplayName,
    senderPhone,
    setSenderPhone,
    messageText,
    setMessageText,
    maxMessageChars: MAX_MESSAGE_CHARS,
    receiptDataUrl,
    receiptFileName,
    isCompressingReceipt,
    isSubmitting,
    chatMessages,
    formFeedback,
    applySimulatorPreset,
    handleReceiptFileChange,
    clearReceipt,
    handleSubmitTestOrder,
  }
}
