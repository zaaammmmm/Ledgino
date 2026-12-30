import { useState } from 'react'
import type { FormEvent } from 'react'
import { apiFetch } from '@/lib/http'
import {
  PAYMENT_CHANNELS,
  type BusinessCategoryOption,
  type PaymentChannelOption,
} from '@/lib/orders/orderFilters'
import type {
  IncomingWebhookResponse,
  NormalizedIncomingMessage,
} from '@/types/api'

interface UseOrderSimulatorOptions {
  isMockMode: boolean
  onSuccessRefresh: () => void
}

export function useOrderSimulator({
  isMockMode,
  onSuccessRefresh,
}: UseOrderSimulatorOptions) {
  const [businessName, setBusinessName] = useState('Dapur Kebuli Ibu Sari')
  const [businessCategory, setBusinessCategory] =
    useState<BusinessCategoryOption>('F&B / Kuliner')
  const [senderPhone, setSenderPhone] = useState('6281200001122')
  const [paymentChannel, setPaymentChannel] =
    useState<PaymentChannelOption>('EWALLET_GOPAY')
  const [ewalletNumber, setEwalletNumber] = useState('081200001122')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formFeedback, setFormFeedback] = useState<{
    type: 'success' | 'error'
    text: string
  } | null>(null)

  const selectedPaymentMeta =
    PAYMENT_CHANNELS.find((p) => p.value === paymentChannel) ??
    PAYMENT_CHANNELS[0]

  function applySimulatorPreset(kind: 'VALID' | 'MISMATCH') {
    setFormFeedback(null)
    if (kind === 'VALID') {
      setBusinessName('Dapur Kebuli Ibu Sari')
      setBusinessCategory('F&B / Kuliner')
      setSenderPhone('6281200004455')
      setPaymentChannel('EWALLET_GOPAY')
      setEwalletNumber('081200004455')
    } else {
      setBusinessName('Kue Basah Mbak Rina')
      setBusinessCategory('F&B / Kuliner')
      setSenderPhone('6285700009911')
      setPaymentChannel('EWALLET_SHOPEEPAY')
      setEwalletNumber('085700009911')
    }
  }

  async function handleSubmitTestOrder(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (isSubmitting) return

    setIsSubmitting(true)
    setFormFeedback(null)

    const paymentSummary = `${selectedPaymentMeta.label} (${ewalletNumber.trim()})`
    const composedMessage = `Simulasi UMKM ${businessName.trim()} [${businessCategory}] · Mutasi E-Wallet: ${paymentSummary}.`

    if (isMockMode) {
      setFormFeedback({
        type: 'success',
        text: `Simulasi ${businessName.trim()} (${businessCategory}) lewat ${paymentSummary} siap dikirim ke backend.`,
      })
      setIsSubmitting(false)
      return
    }

    const payload: NormalizedIncomingMessage = {
      source_channel: 'WEB_SIMULATOR',
      external_message_id: `sim-${Date.now()}`,
      sender_phone: senderPhone.trim(),
      sender_display_name: businessName.trim(),
      message_text: composedMessage,
      receipt_image_base64: null,
    }

    try {
      await apiFetch<IncomingWebhookResponse>('/api/webhooks/incoming', {
        method: 'POST',
        body: JSON.stringify(payload),
      })
      setFormFeedback({
        type: 'success',
        text: 'Simulasi UMKM berhasil masuk ke daftar pesanan.',
      })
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
    businessName,
    setBusinessName,
    businessCategory,
    setBusinessCategory,
    senderPhone,
    setSenderPhone,
    paymentChannel,
    setPaymentChannel,
    ewalletNumber,
    setEwalletNumber,
    isSubmitting,
    formFeedback,
    selectedPaymentMeta,
    applySimulatorPreset,
    handleSubmitTestOrder,
  }
}
