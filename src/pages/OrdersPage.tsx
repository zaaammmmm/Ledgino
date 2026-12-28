import { useEffect, useMemo, useRef, useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpDown,
  Image as ImageIcon,
  Plus,
  Search,
  Send,
  Upload,
  X,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import {
  FRIENDLY_STATUS,
  formatIdr,
  formatShortTime,
} from '../components/DashboardBento/helpers'
import {
  OrdersAnalyticsBoard,
  type OrderFilterKey,
} from '../components/Orders/OrdersAnalyticsBoard'
import { useWorkspace } from '../context/workspace-context'
import { apiFetch } from '../lib/http'
import type {
  ChatReceiptResponse,
  IncomingWebhookResponse,
  NormalizedIncomingMessage,
} from '../types/api'

type SortOption = 'NEWEST' | 'RISK_FIRST' | 'HIGHEST_AMOUNT'

async function compressReceiptFile(
  file: File,
): Promise<{ base64: string; previewUrl: string }> {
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

    let dataUrl = canvas.toDataURL('image/jpeg', 0.78)
    let base64 = dataUrl.split(',')[1] ?? ''
    if (base64.length * 0.75 > 250 * 1024) {
      dataUrl = canvas.toDataURL('image/jpeg', 0.6)
      base64 = dataUrl.split(',')[1] ?? base64
    }
    return { base64, previewUrl: dataUrl }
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

  const [filter, setFilter] = useState<OrderFilterKey>('ALL')
  const [sortBy, setSortBy] = useState<SortOption>('NEWEST')
  const [searchQuery, setSearchQuery] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [senderName, setSenderName] = useState('')
  const [senderPhone, setSenderPhone] = useState('6281200001122')
  const [messageText, setMessageText] = useState('')
  const [receiptBase64, setReceiptBase64] = useState<string | null>(null)
  const [receiptPreviewUrl, setReceiptPreviewUrl] = useState<string | null>(
    null,
  )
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
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    document.title = 'Pesanan Masuk | Ledgino'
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
      clearReceiptUpload()
      return
    }
    try {
      const { base64, previewUrl } = await compressReceiptFile(file)
      setReceiptBase64(base64)
      setReceiptPreviewUrl(previewUrl)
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

  function clearReceiptUpload() {
    setReceiptBase64(null)
    setReceiptPreviewUrl(null)
    setReceiptFileName(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  function applySimulatorPreset(kind: 'VALID' | 'MISMATCH') {
    setFormFeedback(null)
    if (kind === 'VALID') {
      setSenderName('Ibu Dewi [SINTETIS]')
      setSenderPhone('6281200004455')
      setMessageText(
        'Bu Sari, saya pesan 4 box Nasi Kebuli Ayam untuk Sabtu Sore ya. Sudah transfer lunas Rp 180.000.',
      )
    } else {
      setSenderName('Pak Anton [SINTETIS]')
      setSenderPhone('6285700009911')
      setMessageText(
        'Halo Bu, pesan 6 box Nasi Kebuli Ayam Sabtu Pagi. Ini bukti transfer Rp 270.000 (kode TRF-CEK-09).',
      )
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
      clearReceiptUpload()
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
      clearReceiptUpload()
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

  const chats = useMemo(() => workspace?.chats ?? [], [workspace?.chats])
  const pendingCount =
    workspace?.pending_approvals.filter((p) => p.approval_status === 'PENDING')
      .length ?? 0

  const filterCounts = useMemo(
    () => ({
      ALL: chats.length,
      HOLD: chats.filter((c) => c.processing_status === 'HOLD_VERIFICATION')
        .length,
      DONE: chats.filter(
        (c) =>
          c.processing_status === 'ALLOCATED' ||
          c.processing_status === 'RESCHEDULE_OFFERED',
      ).length,
      PENDING: chats.filter(
        (c) =>
          c.processing_status === 'UNPROCESSED' ||
          c.processing_status === 'PROCESSING' ||
          c.processing_status === 'AWAITING_APPROVAL',
      ).length,
    }),
    [chats],
  )

  const filteredChats = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const list = chats.filter((chat) => {
      if (filter === 'PENDING') {
        const isPending =
          chat.processing_status === 'UNPROCESSED' ||
          chat.processing_status === 'PROCESSING' ||
          chat.processing_status === 'AWAITING_APPROVAL'
        if (!isPending) return false
      } else if (filter === 'HOLD') {
        if (chat.processing_status !== 'HOLD_VERIFICATION') return false
      } else if (filter === 'DONE') {
        const isDone =
          chat.processing_status === 'ALLOCATED' ||
          chat.processing_status === 'RESCHEDULE_OFFERED'
        if (!isDone) return false
      }

      if (!q) return true
      return (
        chat.sender_display_name.toLowerCase().includes(q) ||
        chat.message_text.toLowerCase().includes(q)
      )
    })

    return [...list].sort((a, b) => {
      if (sortBy === 'RISK_FIRST') {
        const score = (s: string) =>
          s === 'HOLD_VERIFICATION' ? 0 : s === 'AWAITING_APPROVAL' ? 1 : 2
        const diff = score(a.processing_status) - score(b.processing_status)
        if (diff !== 0) return diff
      }
      if (sortBy === 'HIGHEST_AMOUNT') {
        const amtA = a.extracted_receipt_cache?.claimed_amount_idr ?? 0
        const amtB = b.extracted_receipt_cache?.claimed_amount_idr ?? 0
        if (amtB !== amtA) return amtB - amtA
      }
      return Date.parse(b.received_at) - Date.parse(a.received_at)
    })
  }, [chats, filter, sortBy, searchQuery])

  const hasActiveFilters = filter !== 'ALL' || searchQuery.trim() !== ''
  const withReceiptCount = chats.filter((c) => c.has_receipt_image).length

  return (
    <div className="space-y-6 text-left">
      {/* 1. Wayfarer Page Header */}
      <header className="flex flex-col gap-4 border-b border-hairline pb-6 md:flex-row md:items-end md:justify-between">
        <div className="space-y-1.5">
          <h1 className="font-sans text-[clamp(1.85rem,3.4vw,2.65rem)] font-bold leading-[1.06] tracking-[-0.03em] text-ink text-balance">
            Daftar Pesanan Pelanggan.
          </h1>
          <p className="text-sm sm:text-base font-medium text-ink-muted">
            <strong className="text-ink tabular-nums">{chats.length} pesan</strong> masuk hari ini ·{' '}
            <strong className="text-ink tabular-nums">{withReceiptCount}</strong> melampirkan foto bukti transfer.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          {pendingCount > 0 && (
            <Link
              to="/persetujuan"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-risk-border bg-risk-bg px-5 py-2 text-xs sm:text-sm font-semibold text-risk transition-colors hover:bg-risk hover:text-white no-underline whitespace-nowrap"
            >
              <span>Perlu Putusan ({pendingCount})</span>
              <ArrowRight className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </Link>
          )}
          <button
            type="button"
            aria-expanded={showForm}
            onClick={() => setShowForm((prev) => !prev)}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-ink px-5 py-2 text-xs sm:text-sm font-semibold text-white transition-transform duration-200 hover:-translate-y-0.5 hover:bg-ink-hover whitespace-nowrap"
          >
            {showForm ? (
              <>
                <X className="size-4" strokeWidth={1.9} aria-hidden="true" />
                <span>Tutup Simulator</span>
              </>
            ) : (
              <>
                <Plus className="size-4" strokeWidth={1.9} aria-hidden="true" />
                <span>Tambah Pesan Uji</span>
              </>
            )}
          </button>
        </div>
      </header>

      {/* 2. Upgraded 2-Column Deep-Navy Simulator Console with Live Preview */}
      {showForm && (
        <section
          data-surface="dark"
          aria-label="Form Simulator Pesan Uji"
          className="rounded-[22px] bg-night p-6 sm:p-7 text-on-night space-y-6"
        >
          <div className="flex flex-col gap-4 border-b border-white/14 pb-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-focus-dark">
                Simulator Inbox Web
              </p>
              <h2 className="text-lg sm:text-xl font-bold tracking-[-0.02em] text-white">
                Uji pesan pelanggan masuk tanpa perangkat eksternal.
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-on-night-muted">
                Isi contoh cepat:
              </span>
              <button
                type="button"
                onClick={() => applySimulatorPreset('VALID')}
                className="min-h-9 rounded-full border border-white/20 bg-white/8 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-white/16"
              >
                Pesanan Lunas
              </button>
              <button
                type="button"
                onClick={() => applySimulatorPreset('MISMATCH')}
                className="min-h-9 rounded-full border border-white/20 bg-white/8 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-white/16"
              >
                Uji Struk Selisih
              </button>
            </div>
          </div>

          {formFeedback && (
            <div
              role={formFeedback.type === 'error' ? 'alert' : 'status'}
              className={`rounded-[14px] border px-4 py-3 text-sm font-medium ${
                formFeedback.type === 'error'
                  ? 'border-red-400/40 bg-red-950/50 text-red-200'
                  : 'border-emerald-400/35 bg-emerald-950/40 text-emerald-200'
              }`}
            >
              {formFeedback.text}
            </div>
          )}

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
            {/* Left: Form & Drag-Drop Receipt Uploader */}
            <form
              onSubmit={handleSubmitTestOrder}
              className="space-y-4 lg:col-span-7"
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label
                    htmlFor="sim-name"
                    className="block text-xs font-semibold text-on-night-muted"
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
                    className="min-h-11 w-full rounded-[14px] border border-white/18 bg-white/6 px-4 text-sm text-white placeholder:text-on-night-muted/70 focus:border-focus-dark focus:outline-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <label
                    htmlFor="sim-phone"
                    className="block text-xs font-semibold text-on-night-muted"
                  >
                    Nomor HP Contoh *
                  </label>
                  <input
                    id="sim-phone"
                    type="text"
                    required
                    value={senderPhone}
                    onChange={(e) => setSenderPhone(e.target.value)}
                    className="min-h-11 w-full rounded-[14px] border border-white/18 bg-white/6 px-4 text-sm tabular-nums text-white focus:border-focus-dark focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="sim-message"
                  className="block text-xs font-semibold text-on-night-muted"
                >
                  Isi Pesan Pesanan *
                </label>
                <textarea
                  id="sim-message"
                  rows={3}
                  required
                  maxLength={1000}
                  value={messageText}
                  onChange={(e) => setMessageText(e.target.value)}
                  placeholder="Pesan 4 box Nasi Kebuli Ayam Sabtu Pagi, sudah transfer Rp 180.000."
                  className="w-full rounded-[16px] border border-white/18 bg-white/6 px-4 py-3 text-sm text-white placeholder:text-on-night-muted/70 focus:border-focus-dark focus:outline-none"
                />
              </div>

              {/* Custom Tactile Upload Zone */}
              <div className="space-y-1.5">
                <span className="block text-xs font-semibold text-on-night-muted">
                  Lampiran Foto Bukti Transfer (opsional)
                </span>
                <input
                  ref={fileInputRef}
                  id="sim-receipt"
                  type="file"
                  accept="image/*"
                  onChange={(e) => void handleFileChange(e)}
                  className="sr-only"
                />

                {receiptFileName ? (
                  <div className="flex items-center justify-between gap-3 rounded-[14px] border border-focus-dark/40 bg-white/8 px-4 py-3">
                    <div className="flex items-center gap-3 min-w-0">
                      {receiptPreviewUrl && (
                        <img
                          src={receiptPreviewUrl}
                          alt="Pratinjau foto struk"
                          className="size-10 shrink-0 rounded-[8px] object-cover border border-white/20"
                        />
                      )}
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-white">
                          {receiptFileName}
                        </p>
                        <p className="text-[11px] text-focus-dark">
                          Terkompresi otomatis siap dikirim
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={clearReceiptUpload}
                      aria-label="Hapus lampiran foto"
                      className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
                    >
                      <X className="size-4" aria-hidden="true" />
                    </button>
                  </div>
                ) : (
                  <label
                    htmlFor="sim-receipt"
                    className="flex min-h-14 cursor-pointer items-center justify-between gap-3 rounded-[14px] border border-dashed border-white/25 bg-white/5 px-4 py-3 transition-colors hover:border-focus-dark hover:bg-white/10"
                  >
                    <span className="inline-flex items-center gap-2.5 text-xs font-medium text-on-night-muted">
                      <Upload className="size-4 text-focus-dark shrink-0" aria-hidden="true" />
                      <span>Klik untuk memilih foto bukti transfer (JPG/PNG)</span>
                    </span>
                    <span className="shrink-0 rounded-full bg-white/12 px-3 py-1 text-[11px] font-semibold text-white">
                      Pilih File
                    </span>
                  </label>
                )}
              </div>

              <div className="pt-1">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex min-h-12 w-full sm:w-auto items-center justify-center gap-2 rounded-full bg-white px-6 py-2.5 text-sm font-semibold text-ink transition-transform duration-200 hover:-translate-y-0.5 hover:bg-canvas disabled:opacity-60 whitespace-nowrap"
                >
                  <Send className="size-4" strokeWidth={1.8} aria-hidden="true" />
                  <span>{isSubmitting ? 'Mengirim...' : 'Kirim ke Daftar Pesanan'}</span>
                </button>
              </div>
            </form>

            {/* Right: Live Inbox Preview Card */}
            <aside
              aria-label="Pratinjau Pesan Masuk"
              className="rounded-[18px] border border-white/14 bg-white/5 p-5 space-y-4 lg:col-span-5"
            >
              <div className="flex items-center justify-between gap-2 border-b border-white/12 pb-3">
                <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-focus-dark">
                  Pratinjau Pesan Masuk
                </span>
                <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-semibold text-on-night-muted">
                  Simulator Web
                </span>
              </div>

              <div className="flex items-start gap-3">
                <span
                  aria-hidden="true"
                  className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white/14 text-xs font-bold text-white"
                >
                  {getInitials(senderName || 'Pelanggan')}
                </span>
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="truncate text-sm font-bold text-white">
                      {(senderName || 'Nama Pembeli').replace(/\[.*?\]/g, '').trim()}
                    </p>
                    <span className="text-[11px] text-on-night-muted tabular-nums">
                      Baru saja
                    </span>
                  </div>
                  <p className="text-xs text-on-night-muted tabular-nums">
                    {senderPhone || '6281200001122'}
                  </p>
                  <div className="rounded-[12px] border border-white/12 bg-white/8 p-3 text-xs leading-relaxed text-white/90">
                    {messageText.trim() ||
                      'Isi pesan pesanan pelanggan akan terlihat langsung di sini sebelum dikirim.'}
                  </div>
                  <div className="pt-1 flex items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                        receiptFileName
                          ? 'bg-focus-dark/20 text-focus-dark'
                          : 'bg-white/10 text-on-night-muted'
                      }`}
                    >
                      {receiptFileName
                        ? 'Foto struk terlampir'
                        : 'Tanpa lampiran foto'}
                    </span>
                  </div>
                </div>
              </div>
            </aside>
          </div>
        </section>
      )}

      {/* 3. Visual Analytics Board (Curve Chart + Unique Bezier Branch Flow Diagram) */}
      <OrdersAnalyticsBoard
        chats={chats}
        activeFilter={filter}
        onSelectFilter={setFilter}
      />

      {isLoading && chats.length === 0 && (
        <div
          aria-live="polite"
          className="rounded-[18px] border border-hairline bg-surface px-5 py-4 text-sm text-ink-muted"
        >
          Memuat daftar pesan masuk...
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-[18px] border border-risk-border bg-risk-bg px-5 py-4 text-sm text-risk"
        >
          <span>{errorMessage}</span>
          <button
            type="button"
            onClick={refreshWorkspace}
            className="min-h-11 w-full sm:w-auto rounded-full bg-ink px-5 py-2 text-xs font-semibold text-white hover:bg-ink-hover whitespace-nowrap"
          >
            Muat Ulang
          </button>
        </div>
      )}

      {/* 4. Upgraded Order History Stream with Hairline Tabs, Channel Toggle & Sort */}
      <section
        aria-label="Riwayat Pesan dan Struk Masuk"
        className="rounded-[22px] border border-hairline bg-surface overflow-hidden"
      >
        {/* Top Header + Hairline Underline Tabs (Non-repetitive filter UX) */}
        <div className="border-b border-hairline px-5 pt-5 sm:px-6 sm:pt-6 space-y-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <h2 className="text-base font-bold tracking-[-0.015em] text-ink">
              Riwayat Pesan &amp; Bukti Transfer
            </h2>

            {/* Search + Sort Dropdown */}
            <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
              <div className="relative flex-1 sm:w-60 sm:flex-none">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-ink-muted"
                  strokeWidth={1.8}
                  aria-hidden="true"
                />
                <label htmlFor="order-search-input" className="sr-only">
                  Cari nama pelanggan atau isi pesan
                </label>
                <input
                  id="order-search-input"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari nama / pesanan..."
                  className="min-h-10 w-full rounded-full border border-hairline bg-canvas pl-10 pr-4 text-xs sm:text-sm font-medium text-ink placeholder:text-ink-muted focus:border-ink focus:outline-none"
                />
              </div>

              {/* Sort Selector */}
              <div className="relative inline-flex items-center">
                <ArrowUpDown
                  className="pointer-events-none absolute left-3.5 size-3.5 text-ink-muted"
                  aria-hidden="true"
                />
                <label htmlFor="order-sort-select" className="sr-only">
                  Urutkan pesanan
                </label>
                <select
                  id="order-sort-select"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  className="min-h-10 w-full sm:w-auto appearance-none rounded-full border border-hairline bg-canvas pl-9 pr-8 text-xs font-semibold text-ink focus:border-ink focus:outline-none"
                >
                  <option value="NEWEST">Urutkan: Terbaru</option>
                  <option value="RISK_FIRST">Prioritas: Perlu Dicek</option>
                  <option value="HIGHEST_AMOUNT">Nominal Tertinggi</option>
                </select>
              </div>
            </div>
          </div>

          {/* Hairline Underline Status Tabs */}
          <div className="flex items-center justify-between gap-4 overflow-x-auto">
            <div
              role="tablist"
              aria-label="Tab status pesanan"
              className="flex items-center gap-5 sm:gap-7"
            >
              {(
                [
                  ['ALL', 'Semua Pesanan', filterCounts.ALL],
                  ['HOLD', 'Perlu Dicek', filterCounts.HOLD],
                  ['DONE', 'Sudah Cocok', filterCounts.DONE],
                  ['PENDING', 'Menunggu', filterCounts.PENDING],
                ] as const
              ).map(([key, label, count]) => {
                const isActive = filter === key
                return (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setFilter(key)}
                    className={`relative inline-flex min-h-11 shrink-0 items-center gap-2 pb-3 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
                      isActive
                        ? 'text-ink'
                        : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    <span>{label}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums ${
                        key === 'HOLD' && count > 0
                          ? 'bg-risk-bg text-risk'
                          : isActive
                            ? 'bg-ink text-white'
                            : 'bg-canvas text-ink-muted'
                      }`}
                    >
                      {count}
                    </span>
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-x-0 bottom-0 h-[2.5px] rounded-full bg-accent"
                      />
                    )}
                  </button>
                )
              })}
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => {
                  setFilter('ALL')
                  setSearchQuery('')
                }}
                className="shrink-0 pb-3 text-xs font-semibold text-accent hover:text-accent-hover underline whitespace-nowrap"
              >
                Reset Filter
              </button>
            )}
          </div>
        </div>

        {!isLoading && filteredChats.length === 0 ? (
          <div role="status" className="px-6 py-10 text-left space-y-2">
            <p className="text-base font-bold text-ink">
              Tidak ada pesanan yang cocok dengan filter ini.
            </p>
            <p className="text-sm text-ink-muted">
              Coba ubah tab status, filter kanal, atau hapus kata pencarian Anda.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-hairline">
            {filteredChats.map((chat) => {
              const status = FRIENDLY_STATUS[chat.processing_status]
              const claimed = chat.extracted_receipt_cache?.claimed_amount_idr
              const anomalyNote =
                chat.extracted_receipt_cache?.visual_anomaly_notes
              const isHold = chat.processing_status === 'HOLD_VERIFICATION'
              const cleanName = chat.sender_display_name
                .replace(/\[.*?\]/g, '')
                .trim()

              return (
                <li
                  key={chat.id}
                  className={`p-5 sm:p-6 transition-colors ${
                    isHold ? 'bg-risk-bg/35 hover:bg-risk-bg/55' : 'hover:bg-canvas/55'
                  }`}
                >
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                    <div className="flex items-start gap-3.5 min-w-0 flex-1">
                      <span
                        aria-hidden="true"
                        className={`flex size-11 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                          isHold
                            ? 'border border-risk-border bg-risk-bg text-risk'
                            : 'border border-hairline bg-canvas text-ink'
                        }`}
                      >
                        {getInitials(chat.sender_display_name)}
                      </span>

                      <div className="min-w-0 flex-1 space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-base font-bold text-ink">
                            {cleanName}
                          </p>
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${status.badgeClass}`}
                          >
                            {status.label}
                          </span>
                          <span className="rounded-full border border-hairline bg-canvas px-2.5 py-0.5 text-[11px] font-medium text-ink-muted">
                            {chat.source_channel === 'META_WA'
                              ? 'WhatsApp'
                              : 'Simulator'}
                          </span>
                          <span className="text-xs font-medium text-ink-muted tabular-nums">
                            {formatShortTime(chat.received_at)}
                          </span>
                        </div>

                        <p className="text-sm leading-relaxed text-ink">
                          {chat.message_text}
                        </p>

                        {anomalyNote && (
                          <p className="inline-flex items-start gap-2 rounded-[12px] border border-risk-border bg-risk-bg px-3.5 py-2 text-xs font-semibold text-risk">
                            <AlertTriangle
                              className="mt-0.5 size-3.5 shrink-0"
                              aria-hidden="true"
                            />
                            <span>Catatan pemeriksaan: {anomalyNote}</span>
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center lg:flex-col lg:items-end lg:shrink-0">
                      <div className="text-left lg:text-right">
                        <span className="block text-[10px] font-semibold uppercase tracking-[0.06em] text-ink-muted">
                          Nominal Struk
                        </span>
                        <span
                          className={`text-base font-bold tabular-nums ${
                            isHold ? 'text-risk' : 'text-ink'
                          }`}
                        >
                          {claimed ? formatIdr(claimed) : 'Belum terbaca'}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {chat.has_receipt_image && (
                          <button
                            type="button"
                            onClick={() => void openReceiptModal(chat.id)}
                            className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full border border-hairline bg-canvas px-4 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-ink whitespace-nowrap"
                          >
                            <ImageIcon
                              className="size-3.5 text-accent"
                              strokeWidth={1.8}
                              aria-hidden="true"
                            />
                            <span>Lihat Struk</span>
                          </button>
                        )}

                        {isHold && (
                          <Link
                            to="/persetujuan"
                            className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full border border-risk-border bg-surface px-4 py-1.5 text-xs font-semibold text-risk transition-colors hover:bg-risk hover:text-white no-underline whitespace-nowrap"
                          >
                            <span>Putuskan</span>
                            <ArrowRight className="size-3.5" strokeWidth={1.8} aria-hidden="true" />
                          </Link>
                        )}
                      </div>
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      {/* 5. Receipt Preview Modal */}
      {modalChatId && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4 backdrop-blur-[2px]"
          onClick={() => setModalChatId(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="receipt-modal-title"
            onClick={(e) => e.stopPropagation()}
            className="animate-modal-in w-full max-w-md overflow-hidden rounded-[22px] border border-hairline bg-surface shadow-modal text-left"
          >
            <div className="flex items-center justify-between gap-3 border-b border-hairline px-6 py-4">
              <h2
                id="receipt-modal-title"
                className="text-base font-bold text-ink"
              >
                Detail Bukti Transfer
              </h2>
              <button
                ref={closeBtnRef}
                type="button"
                aria-label="Tutup pratinjau struk"
                onClick={() => setModalChatId(null)}
                className="inline-flex size-10 items-center justify-center rounded-full border border-hairline bg-canvas text-ink hover:border-ink"
              >
                <X className="size-4" strokeWidth={1.9} aria-hidden="true" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              {modalLoading && (
                <p aria-live="polite" className="text-sm text-ink-muted">
                  Memuat foto bukti transfer...
                </p>
              )}

              {modalError && (
                <div
                  role="alert"
                  className="rounded-[14px] border border-risk-border bg-risk-bg p-4 text-sm text-risk space-y-3"
                >
                  <p>{modalError}</p>
                  <button
                    type="button"
                    onClick={() => void openReceiptModal(modalChatId)}
                    className="min-h-10 rounded-full bg-ink px-4 py-1.5 text-xs font-semibold text-white hover:bg-ink-hover"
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
                      className="aspect-4/3 w-full rounded-[14px] border border-hairline bg-canvas object-contain"
                    />
                  ) : (
                    <div className="rounded-[14px] border border-dashed border-hairline bg-canvas p-6 text-left text-sm text-ink-muted">
                      Pratinjau foto asli tampil saat server backend aktif. Data ekstraksi struk tetap dapat diperiksa di bawah ini.
                    </div>
                  )}

                  {modalReceipt.extracted_receipt_cache && (
                    <dl className="divide-y divide-hairline rounded-[16px] border border-hairline bg-canvas px-4 text-sm">
                      <div className="flex items-center justify-between gap-2 py-3">
                        <dt className="text-xs font-medium text-ink-muted">
                          Nominal di Struk
                        </dt>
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
                      <div className="flex items-center justify-between gap-2 py-3">
                        <dt className="text-xs font-medium text-ink-muted">
                          Nama Pengirim
                        </dt>
                        <dd className="font-semibold text-ink">
                          {modalReceipt.extracted_receipt_cache
                            .claimed_sender_name ?? '-'}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between gap-2 py-3">
                        <dt className="text-xs font-medium text-ink-muted">
                          Kode Referensi
                        </dt>
                        <dd className="text-xs font-semibold tabular-nums text-ink">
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
