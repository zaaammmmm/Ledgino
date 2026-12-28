import { useEffect, useRef, useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import {
  Image as ImageIcon,
  Plus,
  Send,
  X,
} from 'lucide-react'
import {
  FRIENDLY_STATUS,
  formatIdr,
  formatShortTime,
} from '../components/DashboardBento/helpers'
import { CheckOrdersSubNav } from '../components/Layout/CheckOrdersSubNav'
import { useWorkspace } from '../context/workspace-context'
import { apiFetch } from '../lib/http'
import type {
  ChatReceiptResponse,
  IncomingWebhookResponse,
  NormalizedIncomingMessage,
} from '../types/api'

async function compressReceiptFile(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file)
  try {
    const maxEdge = 768
    const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height))
    const width = Math.max(1, Math.round(bitmap.width * scale))
    const height = Math.max(1, Math.round(bitmap.height * scale))

    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Canvas tidak tersedia di browser ini.')
    ctx.drawImage(bitmap, 0, 0, width, height)

    const dataUrl = canvas.toDataURL('image/jpeg', 0.78)
    const base64 = dataUrl.split(',')[1] ?? ''
    if (base64.length * 0.75 > 250 * 1024) {
      return canvas.toDataURL('image/jpeg', 0.6).split(',')[1] ?? base64
    }
    return base64
  } finally {
    bitmap.close()
  }
}

function getInitials(name: string): string {
  const clean = name.replace(/\[.*?\]/g, '').trim()
  const parts = clean.split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'P'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
}

export function OrdersPage() {
  const { workspace, isLoading, isMockMode, errorMessage, refreshWorkspace } =
    useWorkspace()

  const [filter, setFilter] = useState<'ALL' | 'PENDING' | 'DONE' | 'HOLD'>(
    'ALL',
  )
  const [showForm, setShowForm] = useState(false)
  const [senderName, setSenderName] = useState('')
  const [senderPhone, setSenderPhone] = useState('6281200001122')
  const [messageText, setMessageText] = useState('')
  const [receiptBase64, setReceiptBase64] = useState<string | null>(null)
  const [receiptFileName, setReceiptFileName] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formFeedback, setFormFeedback] = useState<{
    type: 'success' | 'error'
    text: string
  } | null>(null)

  const [modalChatId, setModalChatId] = useState<string | null>(null)
  const [modalReceipt, setModalReceipt] = useState<ChatReceiptResponse | null>(
    null,
  )
  const [modalLoading, setModalLoading] = useState(false)
  const [modalError, setModalError] = useState<string | null>(null)
  const closeBtnRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    document.title = 'Semua Pesanan | Ledgino'
    return () => {
      document.title = 'Ledgino'
    }
  }, [])

  useEffect(() => {
    if (!modalChatId) return
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setModalChatId(null)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    queueMicrotask(() => closeBtnRef.current?.focus())
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [modalChatId])

  async function openReceiptModal(chatId: string) {
    setModalChatId(chatId)
    setModalReceipt(null)
    setModalError(null)
    setModalLoading(true)

    if (isMockMode) {
      const chat = workspace?.chats.find((c) => c.id === chatId)
      setModalReceipt({
        chat_id: chatId,
        receipt_image_data: '',
        receipt_sha256: chat?.receipt_sha256 ?? null,
        extracted_receipt_cache: chat?.extracted_receipt_cache ?? null,
      })
      setModalLoading(false)
      return
    }

    try {
      const data = await apiFetch<ChatReceiptResponse>(
        `/api/chats/${encodeURIComponent(chatId)}/receipt`,
      )
      setModalReceipt(data)
    } catch (err) {
      setModalError(
        err instanceof Error
          ? `Gagal memuat foto struk: ${err.message}`
          : 'Gagal memuat foto struk dari server.',
      )
    } finally {
      setModalLoading(false)
    }
  }

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) {
      setReceiptBase64(null)
      setReceiptFileName(null)
      return
    }
    try {
      const compressed = await compressReceiptFile(file)
      setReceiptBase64(compressed)
      setReceiptFileName(file.name)
      setFormFeedback(null)
    } catch (err) {
      setFormFeedback({
        type: 'error',
        text:
          err instanceof Error
            ? `Gagal mengompresi gambar: ${err.message}`
            : 'Gagal memproses gambar struk.',
      })
    }
  }

  async function handleSubmitTestOrder(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (isSubmitting) return

    setIsSubmitting(true)
    setFormFeedback(null)

    if (isMockMode) {
      setSenderName('')
      setMessageText('')
      setReceiptBase64(null)
      setReceiptFileName(null)
      setFormFeedback({
        type: 'success',
        text: 'Mode contoh lokal: formulir tervalidasi. Sambungkan server backend untuk menyimpan pesan baru ke database.',
      })
      setIsSubmitting(false)
      return
    }

    const payload: NormalizedIncomingMessage = {
      source_channel: 'WEB_SIMULATOR',
      external_message_id: `sim-${Date.now()}`,
      sender_phone: senderPhone.trim(),
      sender_display_name: senderName.trim(),
      message_text: messageText.trim(),
      receipt_image_base64: receiptBase64,
    }

    try {
      await apiFetch<IncomingWebhookResponse>('/api/webhooks/incoming', {
        method: 'POST',
        body: JSON.stringify(payload),
      })
      setSenderName('')
      setMessageText('')
      setReceiptBase64(null)
      setReceiptFileName(null)
      setFormFeedback({
        type: 'success',
        text: 'Pesan uji berhasil masuk ke daftar pesanan.',
      })
      refreshWorkspace()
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

  const chats = workspace?.chats ?? []
  const filteredChats = chats.filter((chat) => {
    if (filter === 'PENDING') {
      return (
        chat.processing_status === 'UNPROCESSED' ||
        chat.processing_status === 'PROCESSING' ||
        chat.processing_status === 'AWAITING_APPROVAL'
      )
    }
    if (filter === 'HOLD') return chat.processing_status === 'HOLD_VERIFICATION'
    if (filter === 'DONE') {
      return (
        chat.processing_status === 'ALLOCATED' ||
        chat.processing_status === 'RESCHEDULE_OFFERED'
      )
    }
    return true
  })

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-[clamp(1.5rem,2.2vw,1.875rem)] font-bold leading-tight tracking-[-0.02em] text-ink">
            Cek &amp; Pesan
          </h1>
          <p className="text-sm text-ink-muted">
            Daftar pesan pelanggan beserta foto bukti transfer yang masuk.
          </p>
        </div>

        <button
          type="button"
          aria-expanded={showForm}
          onClick={() => setShowForm((prev) => !prev)}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-[10px] border border-input-border bg-surface px-3.5 py-2 text-sm font-semibold text-ink transition-colors hover:bg-subtle"
        >
          <Plus className="size-4" strokeWidth={1.9} aria-hidden="true" />
          <span>{showForm ? 'Tutup Form' : 'Tambah Pesan Uji'}</span>
        </button>
      </header>

      <CheckOrdersSubNav />

      {showForm && (
        <section
          aria-label="Form Simulator Pesan Uji"
          className="rounded-[18px] border border-hairline bg-surface p-5 space-y-4"
        >
          <h2 className="text-base font-bold text-ink">
            Kirim Pesan Uji (Simulator)
          </h2>

          {formFeedback && (
            <div
              role={formFeedback.type === 'error' ? 'alert' : 'status'}
              className={`rounded-[10px] border px-4 py-3 text-sm font-medium ${
                formFeedback.type === 'error'
                  ? 'border-risk-border bg-risk-bg text-risk'
                  : 'border-safe-border bg-safe-bg text-safe'
              }`}
            >
              {formFeedback.text}
            </div>
          )}

          <form onSubmit={handleSubmitTestOrder} className="space-y-3.5">
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div className="space-y-1">
                <label
                  htmlFor="sim-name"
                  className="block text-xs font-semibold text-ink"
                >
                  Nama Pembeli *
                </label>
                <input
                  id="sim-name"
                  type="text"
                  required
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  placeholder="Contoh: Ibu Dewi [SINTETIS]"
                  className="w-full min-h-11 rounded-[10px] border border-input-border bg-surface px-3.5 py-2 text-sm text-ink"
                />
              </div>
              <div className="space-y-1">
                <label
                  htmlFor="sim-phone"
                  className="block text-xs font-semibold text-ink"
                >
                  Nomor HP Contoh *
                </label>
                <input
                  id="sim-phone"
                  type="text"
                  required
                  value={senderPhone}
                  onChange={(e) => setSenderPhone(e.target.value)}
                  className="w-full min-h-11 rounded-[10px] border border-input-border bg-surface px-3.5 py-2 font-mono text-sm text-ink"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="sim-message"
                className="block text-xs font-semibold text-ink"
              >
                Isi Pesan Pesanan *
              </label>
              <textarea
                id="sim-message"
                rows={2}
                required
                maxLength={1000}
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                placeholder="Pesan 4 box Nasi Kebuli Ayam Sabtu Pagi, sudah transfer Rp 180.000."
                className="w-full rounded-[10px] border border-input-border bg-surface px-3.5 py-2.5 text-sm text-ink"
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="sim-receipt"
                className="block text-xs font-semibold text-ink"
              >
                Foto Bukti Transfer (opsional)
              </label>
              <input
                id="sim-receipt"
                type="file"
                accept="image/*"
                onChange={(e) => void handleFileChange(e)}
                className="block w-full text-xs text-ink-muted file:mr-3 file:min-h-11 file:rounded-[10px] file:border file:border-input-border file:bg-canvas file:px-3.5 file:py-2 file:text-xs file:font-semibold file:text-ink"
              />
              {receiptFileName && (
                <p className="text-xs text-safe">Terpilih: {receiptFileName}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex min-h-12 w-full sm:w-auto items-center justify-center gap-2 rounded-[10px] bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover disabled:opacity-65"
            >
              <Send className="size-4" strokeWidth={1.75} aria-hidden="true" />
              <span>{isSubmitting ? 'Mengirim...' : 'Kirim Pesan Uji'}</span>
            </button>
          </form>
        </section>
      )}

      {/* Quick Filter Chips */}
      <div
        role="group"
        aria-label="Filter status pesan"
        className="flex flex-wrap gap-2"
      >
        {(
          [
            ['ALL', 'Semua'],
            ['PENDING', 'Menunggu'],
            ['DONE', 'Sudah Cocok'],
            ['HOLD', 'Perlu Dicek'],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            aria-pressed={filter === key}
            onClick={() => setFilter(key)}
            className={`min-h-10 rounded-full border px-4 py-1.5 text-xs sm:text-sm font-semibold transition-colors ${
              filter === key
                ? 'border-ink bg-ink text-white'
                : 'border-hairline bg-surface text-ink-muted hover:bg-subtle hover:text-ink'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {isLoading && chats.length === 0 && (
        <div
          aria-live="polite"
          className="rounded-[14px] border border-hairline bg-surface px-4 py-3 text-sm text-ink-muted"
        >
          Memuat daftar pesan masuk...
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-risk-border bg-risk-bg px-4 py-3.5 text-sm text-risk"
        >
          <span>{errorMessage}</span>
          <button
            type="button"
            onClick={refreshWorkspace}
            className="min-h-11 rounded-[10px] bg-risk px-4 py-2 text-xs font-semibold text-white hover:bg-risk-hover"
          >
            Muat Ulang
          </button>
        </div>
      )}

      {/* WhatsApp-Style Chat List */}
      {!isLoading && filteredChats.length === 0 ? (
        <div
          role="status"
          className="rounded-[18px] border border-hairline bg-surface px-6 py-12 text-center space-y-1.5"
        >
          <p className="text-base font-semibold text-ink">
            Belum ada pesanan pada kategori ini
          </p>
          <p className="text-sm text-ink-muted">
            Tekan Tambah Pesan Uji di kanan atas untuk mencoba pesan masuk.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-hairline overflow-hidden rounded-[18px] border border-hairline bg-surface">
          {filteredChats.map((chat) => {
            const status = FRIENDLY_STATUS[chat.processing_status]
            const claimed = chat.extracted_receipt_cache?.claimed_amount_idr

            return (
              <li
                key={chat.id}
                className="flex items-start gap-3.5 p-4 sm:p-5 transition-colors hover:bg-canvas/60"
              >
                {/* Avatar Initials */}
                <span
                  aria-hidden="true"
                  className="flex size-11 shrink-0 items-center justify-center rounded-full bg-subtle font-display text-sm font-bold text-ink"
                >
                  {getInitials(chat.sender_display_name)}
                </span>

                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="truncate text-base font-bold text-ink">
                      {chat.sender_display_name}
                    </p>
                    <span className="font-mono text-xs text-ink-muted">
                      {formatShortTime(chat.received_at)}
                    </span>
                  </div>

                  <p className="text-sm leading-relaxed text-ink">
                    {chat.message_text}
                  </p>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-[6px] border px-2.5 py-0.5 text-xs font-semibold ${status.badgeClass}`}
                      >
                        {status.label}
                      </span>
                      {claimed ? (
                        <span className="text-xs font-semibold tabular-nums text-ink-muted">
                          Struk: {formatIdr(claimed)}
                        </span>
                      ) : null}
                    </div>

                    {chat.has_receipt_image && (
                      <button
                        type="button"
                        onClick={() => void openReceiptModal(chat.id)}
                        className="inline-flex min-h-10 items-center gap-1.5 rounded-[10px] border border-input-border bg-canvas px-3 py-1.5 text-xs font-semibold text-ink hover:bg-subtle"
                      >
                        <ImageIcon className="size-4 text-accent" strokeWidth={1.75} aria-hidden="true" />
                        <span>Lihat Struk</span>
                      </button>
                    )}
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      )}

      {/* Receipt Preview Modal */}
      {modalChatId && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4"
          onClick={() => setModalChatId(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="receipt-modal-title"
            onClick={(e) => e.stopPropagation()}
            className="animate-modal-in w-full max-w-md overflow-hidden rounded-[18px] border border-hairline bg-surface shadow-modal"
          >
            <div className="flex items-center justify-between gap-3 border-b border-hairline px-5 py-4">
              <h2
                id="receipt-modal-title"
                className="text-base font-bold text-ink"
              >
                Info Bukti Transfer
              </h2>
              <button
                ref={closeBtnRef}
                type="button"
                aria-label="Tutup pratinjau struk"
                onClick={() => setModalChatId(null)}
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-[10px] border border-input-border bg-canvas text-ink hover:bg-subtle"
              >
                <X className="size-4" strokeWidth={1.9} aria-hidden="true" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {modalLoading && (
                <p aria-live="polite" className="text-sm text-ink-muted">
                  Memuat foto bukti transfer...
                </p>
              )}

              {modalError && (
                <div
                  role="alert"
                  className="rounded-[10px] border border-risk-border bg-risk-bg p-4 text-sm text-risk space-y-3"
                >
                  <p>{modalError}</p>
                  <button
                    type="button"
                    onClick={() => void openReceiptModal(modalChatId)}
                    className="min-h-11 rounded-[10px] bg-risk px-4 py-2 text-xs font-semibold text-white"
                  >
                    Muat Ulang
                  </button>
                </div>
              )}

              {modalReceipt && (
                <>
                  {modalReceipt.receipt_image_data ? (
                    <img
                      src={
                        modalReceipt.receipt_image_data.startsWith('data:')
                          ? modalReceipt.receipt_image_data
                          : `data:image/jpeg;base64,${modalReceipt.receipt_image_data}`
                      }
                      alt="Foto bukti transfer pelanggan"
                      width={640}
                      height={480}
                      className="aspect-4/3 w-full rounded-[12px] border border-hairline bg-canvas object-contain"
                    />
                  ) : (
                    <div className="rounded-[12px] border border-dashed border-input-border bg-canvas p-6 text-center text-sm text-ink-muted">
                      Pratinjau foto asli tampil saat server backend aktif.
                    </div>
                  )}

                  {modalReceipt.extracted_receipt_cache && (
                    <dl className="space-y-2 rounded-[12px] border border-hairline bg-canvas p-4 text-sm">
                      <div className="flex justify-between gap-2">
                        <dt className="text-ink-muted">Nominal di Struk</dt>
                        <dd className="font-bold tabular-nums text-ink">
                          {modalReceipt.extracted_receipt_cache
                            .claimed_amount_idr
                            ? formatIdr(
                                modalReceipt.extracted_receipt_cache
                                  .claimed_amount_idr,
                              )
                            : 'Belum terbaca'}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-ink-muted">Nama Pengirim</dt>
                        <dd className="font-semibold text-ink">
                          {modalReceipt.extracted_receipt_cache
                            .claimed_sender_name ?? '-'}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-ink-muted">Kode Referensi</dt>
                        <dd className="font-mono text-xs text-ink">
                          {modalReceipt.extracted_receipt_cache
                            .claimed_reference_code ?? '-'}
                        </dd>
                      </div>
                    </dl>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
