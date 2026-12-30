import { useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { apiFetch } from '@/lib/http'
import type {
  IncomingWebhookResponse,
  NormalizedIncomingMessage,
} from '@/types/api'

const MAX_MESSAGE_CHARS = 1000
const MAX_IMAGE_DIM = 768
const MAX_COMPRESSED_BYTES = 250 * 1024

interface UseOrderSimulatorOptions {
  isMockMode: boolean
  onSuccessRefresh: () => void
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
    if (!ctx) {
      throw new Error('Browser tidak mendukung kompresi gambar struk.')
    }
    ctx.fillStyle = '#FFFFFF'
    ctx.fillRect(0, 0, targetW, targetH)
    ctx.drawImage(img, 0, 0, targetW, targetH)

    for (const quality of [0.82, 0.7, 0.56, 0.42]) {
      const dataUrl = canvas.toDataURL('image/jpeg', quality)
      if (estimateDataUrlBytes(dataUrl) <= MAX_COMPRESSED_BYTES) {
        return dataUrl
      }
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
  const [senderDisplayName, setSenderDisplayName] = useState(
    'Rina Kartika [DATA SINTETIS DEMO]',
  )
  const [senderPhone, setSenderPhone] = useState('6281200000101')
  const [messageText, setMessageText] = useState(
    'Kak pesan Nasi Kebuli Ayam 6 box untuk PO Sabtu Pagi ya, sudah transfer Rp270.000 (ref REF-SBA-001).',
  )
  const [receiptDataUrl, setReceiptDataUrl] = useState<string | null>(null)
  const [receiptFileName, setReceiptFileName] = useState<string | null>(null)
  const [isCompressingReceipt, setIsCompressingReceipt] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formFeedback, setFormFeedback] = useState<{
    type: 'success' | 'error'
    text: string
  } | null>(null)

  function applySimulatorPreset(kind: 'VALID' | 'MISMATCH') {
    setFormFeedback(null)
    if (kind === 'VALID') {
      setSenderDisplayName('Rina Kartika [DATA SINTETIS DEMO]')
      setSenderPhone('6281200000101')
      setMessageText(
        'Kak pesan Nasi Kebuli Ayam 6 box untuk PO Sabtu Pagi ya, sudah transfer Rp270.000 (ref REF-SBA-001).',
      )
    } else {
      setSenderDisplayName('Hendra Wijaya [DATA SINTETIS DEMO]')
      setSenderPhone('6281200000103')
      setMessageText(
        'Pesan cepat Nasi Kebuli Ayam 8 box PO Sabtu Pagi, ini struk transfer Rp360.000 ref REF-FAKE-999 tolong segera dimasak!',
      )
    }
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
        text:
          err instanceof Error
            ? err.message
            : 'Gagal memproses gambar struk.',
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
    const cleanMessage = messageText.trim()

    if (!cleanName || !cleanPhone || !cleanMessage) {
      setFormFeedback({
        type: 'error',
        text: 'Nama pembeli, nomor WhatsApp, dan pesan pesanan wajib diisi.',
      })
      return
    }
    if (cleanMessage.length > MAX_MESSAGE_CHARS) {
      setFormFeedback({
        type: 'error',
        text: `Panjang pesan maksimal ${MAX_MESSAGE_CHARS} karakter.`,
      })
      return
    }

    setIsSubmitting(true)
    setFormFeedback(null)

    if (isMockMode) {
      setFormFeedback({
        type: 'success',
        text: `Pesan simulasi dari ${cleanName} siap dikirim saat terhubung ke server backend.`,
      })
      setIsSubmitting(false)
      return
    }

    const payload: NormalizedIncomingMessage = {
      source_channel: 'WEB_SIMULATOR',
      external_message_id: `sim-${Date.now()}`,
      sender_phone: cleanPhone,
      sender_display_name: cleanName,
      message_text: cleanMessage,
      receipt_image_base64: receiptDataUrl,
    }

    try {
      await apiFetch<IncomingWebhookResponse>('/api/webhooks/incoming', {
        method: 'POST',
        body: JSON.stringify(payload),
      })
      setFormFeedback({
        type: 'success',
        text: 'Pesan uji pembeli masuk ke daftar pesanan. Klik "Jalankan Agen" di Ringkasan untuk memproses.',
      })
      clearReceipt()
      onSuccessRefresh()
    } catch (err) {
      setFormFeedback({
        type: 'error',
        text:
          err instanceof Error
            ? `Gagal mengirim pesan uji: ${err.message}`
            : 'Gagal mengirim pesan uji.',
      })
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
    formFeedback,
    applySimulatorPreset,
    handleReceiptFileChange,
    clearReceipt,
    handleSubmitTestOrder,
  }
}
