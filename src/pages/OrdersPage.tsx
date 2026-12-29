import { useEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties, FormEvent } from 'react'
import { createPortal } from 'react-dom'
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpDown,
  Image as ImageIcon,
  Plus,
  Search,
  Send,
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
import { OriginSelect } from '../components/ui/OriginSelect'
import {
  OrdersSkeleton,
  ReceiptModalSkeleton,
} from '../components/ui/SectionSkeletons'
import { useWorkspace } from '../context/workspace-context'
import { apiFetch } from '../lib/http'
import type {
  ChatReceiptResponse,
  IncomingWebhookResponse,
  NormalizedIncomingMessage,
} from '../types/api'

type SortOption = 'NEWEST' | 'RISK_FIRST' | 'HIGHEST_AMOUNT'
type BusinessCategoryOption =
  | 'F&B / Kuliner'
  | 'Fashion & Busana'
  | 'Kriya & Kerajinan'
  | 'Sembako & Retail'
  | 'Jasa & Layanan'
type PaymentChannelOption =
  | 'EWALLET_GOPAY'
  | 'EWALLET_SHOPEEPAY'
  | 'EWALLET_DANA'
  | 'EWALLET_OVO'
  | 'EWALLET_LINKAJA'

const BUSINESS_CATEGORIES: BusinessCategoryOption[] = [
  'F&B / Kuliner',
  'Fashion & Busana',
  'Kriya & Kerajinan',
  'Sembako & Retail',
  'Jasa & Layanan',
]

const PAYMENT_CHANNELS: Array<{
  value: PaymentChannelOption
  label: string
}> = [
    { value: 'EWALLET_GOPAY', label: 'GoPay' },
    { value: 'EWALLET_SHOPEEPAY', label: 'ShopeePay' },
    { value: 'EWALLET_DANA', label: 'DANA' },
    { value: 'EWALLET_OVO', label: 'OVO' },
    { value: 'EWALLET_LINKAJA', label: 'LinkAja' },
  ]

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
  const [sortBy, setSortBy] = useState<SortOption>('RISK_FIRST')
  const [searchQuery, setSearchQuery] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [fabMenuOpen, setFabMenuOpen] = useState(false)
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

  const [modalChatId, setModalChatId] = useState<string | null>(null)
  const [modalReceipt, setModalReceipt] = useState<ChatReceiptResponse | null>(
    null,
  )
  const [modalLoading, setModalLoading] = useState(false)
  const [modalError, setModalError] = useState<string | null>(null)
  const closeBtnRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    document.title = 'Pesanan Masuk | Ledgino'
    return () => {
      document.title = 'Ledgino'
    }
  }, [])

  useEffect(() => {
    if (!fabMenuOpen) return
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setFabMenuOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [fabMenuOpen])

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
    <div className="space-y-4 lg:space-y-6 pb-16 lg:pb-0 text-left">
      {/* 1. Wayfarer Page Header (Mobile hides tall stacked buttons; they move to thumb-zone FAB below) */}
      <header className="flex flex-col gap-3 border-b border-hairline pb-4 lg:pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-1">
          <h1 className="font-sans text-[clamp(1.65rem,3.4vw,2.65rem)] font-bold leading-[1.08] tracking-[-0.03em] text-ink text-balance">
            Daftar Pesanan.
          </h1>
          <p className="text-xs sm:text-base font-medium text-ink-muted tabular-nums">
            <strong className="text-ink">{chats.length} pesan</strong> ·{' '}
            <strong className="text-ink">{withReceiptCount}</strong> bukti transfer.
          </p>
        </div>

        {/* Desktop-only top header actions (Mobile uses thumb-zone bottom bar) */}
        <div className="hidden lg:flex items-center gap-2">
          {pendingCount > 0 && (
            <Link
              to="/persetujuan"
              className="t-press inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-risk-border bg-risk-bg px-5 py-2 text-sm font-semibold text-risk hover:bg-risk hover:text-white no-underline whitespace-nowrap"
            >
              <span>Perlu Putusan ({pendingCount})</span>
              <ArrowRight className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </Link>
          )}
          <button
            type="button"
            aria-expanded={showForm}
            onClick={() => setShowForm((prev) => !prev)}
            className="t-press inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-ink px-5 py-2 text-sm font-semibold text-white hover:bg-ink-hover whitespace-nowrap"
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

      {/* 2. Deep-Navy Simulator Console (Bottom-Sheet from thumb zone on mobile <1024px, inline drawer on desktop) */}
      {showForm && (
        <div
          className="t-modal-backdrop fixed inset-0 z-50 flex items-end bg-ink/50 p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] backdrop-blur-[2px] lg:static lg:inset-auto lg:z-auto lg:block lg:bg-transparent lg:p-0 lg:backdrop-blur-none lg:animate-none"
          onClick={() => setShowForm(false)}
        >
          <section
            data-surface="dark"
            aria-label="Form Simulator Pesan Uji"
            onClick={(e) => e.stopPropagation()}
            style={{ '--t-origin': 'top right' } as CSSProperties}
            className="t-modal-surface lg:t-collapse-in w-full max-h-[86dvh] overflow-y-auto lg:max-h-none lg:overflow-visible rounded-[22px] bg-night p-5 sm:p-7 text-on-night space-y-5 lg:space-y-6 shadow-[0_24px_60px_rgba(15,23,42,0.4)] lg:shadow-none"
          >
            <div className="flex flex-col gap-3 border-b border-white/14 pb-4 lg:flex-row lg:items-end lg:justify-between">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-0.5">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-focus-dark">
                    Simulator Inbox Web
                  </p>
                  <h2 className="text-base sm:text-xl font-bold tracking-[-0.02em] text-white">
                    Kirim Pesan Uji Pelanggan
                  </h2>
                </div>
                <button
                  type="button"
                  aria-label="Tutup simulator"
                  onClick={() => setShowForm(false)}
                  className="t-press inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white hover:bg-white/20 lg:hidden"
                >
                  <X className="size-4" strokeWidth={2} aria-hidden="true" />
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-on-night-muted">
                  Contoh cepat:
                </span>
                <button
                  type="button"
                  onClick={() => applySimulatorPreset('VALID')}
                  className="t-press min-h-10 rounded-full border border-white/20 bg-white/8 px-3.5 text-xs font-semibold text-white hover:bg-white/16"
                >
                  Contoh GoPay
                </button>
                <button
                  type="button"
                  onClick={() => applySimulatorPreset('MISMATCH')}
                  className="t-press min-h-10 rounded-full border border-white/20 bg-white/8 px-3.5 text-xs font-semibold text-white hover:bg-white/16"
                >
                  Contoh ShopeePay
                </button>
              </div>
            </div>

            {formFeedback && (
              <div
                role={formFeedback.type === 'error' ? 'alert' : 'status'}
                className={`rounded-[14px] border px-4 py-3 text-sm font-medium ${formFeedback.type === 'error'
                  ? 'border-red-400/40 bg-red-950/50 text-red-200'
                  : 'border-emerald-400/35 bg-emerald-950/40 text-emerald-200'
                  }`}
              >
                {formFeedback.text}
              </div>
            )}

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
              {/* Left: UMKM Simulator Form */}
              <form
                onSubmit={handleSubmitTestOrder}
                className="space-y-4 lg:col-span-7"
              >
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="sim-business-name"
                      className="block text-xs font-semibold text-on-night-muted"
                    >
                      Nama Usaha (UMKM) *
                    </label>
                    <input
                      id="sim-business-name"
                      type="text"
                      required
                      value={businessName}
                      onChange={(e) => setBusinessName(e.target.value)}
                      placeholder="Contoh: Dapur Kebuli Ibu Sari"
                      className="min-h-12 w-full rounded-[14px] border border-white/18 bg-white/6 px-4 text-sm text-white placeholder:text-on-night-muted/70 focus:border-focus-dark focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="sim-category"
                      className="block text-xs font-semibold text-on-night-muted"
                    >
                      Kategori Usaha *
                    </label>
                    <select
                      id="sim-category"
                      value={businessCategory}
                      onChange={(e) =>
                        setBusinessCategory(
                          e.target.value as BusinessCategoryOption,
                        )
                      }
                      className="min-h-12 w-full rounded-[14px] border border-white/18 bg-night-card px-4 text-sm font-medium text-white focus:border-focus-dark focus:outline-none"
                    >
                      {BUSINESS_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat} className="bg-night text-white">
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="sim-phone"
                      className="block text-xs font-semibold text-on-night-muted"
                    >
                      No HP (WhatsApp) *
                    </label>
                    <input
                      id="sim-phone"
                      type="tel"
                      required
                      value={senderPhone}
                      onChange={(e) => setSenderPhone(e.target.value)}
                      placeholder="62812xxxx"
                      className="min-h-12 w-full rounded-[14px] border border-white/18 bg-white/6 px-4 text-sm tabular-nums text-white placeholder:text-on-night-muted/70 focus:border-focus-dark focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="sim-payment-channel"
                      className="block text-xs font-semibold text-on-night-muted"
                    >
                      Mutasi E-Wallet *
                    </label>
                    <select
                      id="sim-payment-channel"
                      value={paymentChannel}
                      onChange={(e) =>
                        setPaymentChannel(e.target.value as PaymentChannelOption)
                      }
                      className="min-h-12 w-full rounded-[14px] border border-white/18 bg-night-card px-4 text-sm font-medium text-white focus:border-focus-dark focus:outline-none"
                    >
                      {PAYMENT_CHANNELS.map((ch) => (
                        <option
                          key={ch.value}
                          value={ch.value}
                          className="bg-night text-white"
                        >
                          {ch.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="sim-ewallet-number"
                    className="block text-xs font-semibold text-focus-dark"
                  >
                    Nomor E-Wallet ({selectedPaymentMeta.label}) *
                  </label>
                  <input
                    id="sim-ewallet-number"
                    type="tel"
                    required
                    value={ewalletNumber}
                    onChange={(e) => setEwalletNumber(e.target.value)}
                    placeholder="Contoh: 081234567890"
                    className="min-h-12 w-full rounded-[14px] border border-focus-dark/45 bg-white/8 px-4 text-sm tabular-nums text-white placeholder:text-on-night-muted/70 focus:border-focus-dark focus:outline-none"
                  />
                </div>

                <div className="pt-1">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="t-press inline-flex min-h-12 w-full sm:w-auto items-center justify-center gap-2 rounded-full bg-white px-6 py-2.5 text-sm font-semibold text-ink hover:bg-canvas disabled:opacity-60 whitespace-nowrap"
                  >
                    <Send className="size-4" strokeWidth={1.8} aria-hidden="true" />
                    <span>{isSubmitting ? 'Mengirim...' : 'Jalankan Simulasi'}</span>
                  </button>
                </div>
              </form>

              {/* Right: Live UMKM Simulation Preview Card */}
              <aside
                aria-label="Pratinjau Simulasi UMKM"
                className="rounded-[18px] border border-white/14 bg-white/5 p-5 space-y-4 lg:col-span-5"
              >
                <div className="flex items-center justify-between gap-2 border-b border-white/12 pb-3">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-focus-dark">
                    Pratinjau Data Simulasi
                  </span>
                  <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-semibold text-white">
                    {businessCategory}
                  </span>
                </div>

                <div className="flex items-start gap-3">
                  <span
                    aria-hidden="true"
                    className="flex size-12 shrink-0 items-center justify-center rounded-[12px] bg-white/14 text-xs font-bold text-white"
                  >
                    {getInitials(businessName || 'UMKM')}
                  </span>
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="truncate text-sm font-bold text-white">
                      {businessName || 'Nama Usaha UMKM'}
                    </p>
                    <p className="text-xs text-on-night-muted tabular-nums">
                      WA: {senderPhone || '6281200001122'}
                    </p>
                    <div className="rounded-[12px] border border-white/12 bg-white/8 p-3 text-xs leading-relaxed text-white/90 space-y-1 tabular-nums">
                      <p className="font-semibold text-focus-dark">
                        E-Wallet · {selectedPaymentMeta.label}
                      </p>
                      <p className="text-white">
                        No. E-Wallet: {ewalletNumber || 'Belum diisi'}
                      </p>
                    </div>
                  </div>
                </div>
              </aside>
            </div>
          </section>
        </div>
      )}

      {isLoading ? (
        <OrdersSkeleton />
      ) : (
        <>
          {/* 3. Visual Analytics Board */}
          <OrdersAnalyticsBoard
            chats={chats}
            activeFilter={filter}
            onSelectFilter={setFilter}
          />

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

          {/* 4. Upgraded Order History Stream with Origin Menus & 50ms Staggered Rows */}
          <section
            aria-label="Riwayat Pesan dan Struk Masuk"
            className="rounded-[20px] sm:rounded-[22px] border border-hairline bg-surface"
          >
            {/* Top Header + Search + Origin-Anchored Status & Sort Menus */}
            <div className="border-b border-hairline px-4 pt-4 pb-4 sm:px-6 sm:pt-6 space-y-3">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <h2 className="text-base font-bold tracking-[-0.015em] text-ink">
                  Riwayat Pesan &amp; Bukti Transfer
                </h2>

                {/* Search + Origin-Anchored Dropdowns */}
                <div className="grid grid-cols-1 gap-2 sm:flex sm:flex-wrap sm:items-center">
                  <div className="relative sm:w-56">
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
                      className="min-h-12 sm:min-h-11 w-full rounded-full border border-hairline bg-canvas pl-10 pr-4 text-xs sm:text-sm font-medium text-ink placeholder:text-ink-muted focus:border-ink focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
                    <OriginSelect<OrderFilterKey>
                      ariaLabel="Filter status pesanan"
                      value={filter}
                      onChange={setFilter}
                      align="left"
                      options={[
                        { value: 'ALL', label: 'Semua', count: filterCounts.ALL },
                        {
                          value: 'HOLD',
                          label: 'Perlu Dicek',
                          count: filterCounts.HOLD,
                          dotClass: 'bg-risk',
                        },
                        {
                          value: 'PENDING',
                          label: 'Menunggu',
                          count: filterCounts.PENDING,
                          dotClass: 'bg-wait',
                        },
                        {
                          value: 'DONE',
                          label: 'Sudah Cocok',
                          count: filterCounts.DONE,
                          dotClass: 'bg-safe',
                        },
                      ]}
                    />

                    <OriginSelect<SortOption>
                      ariaLabel="Urutkan pesanan"
                      value={sortBy}
                      onChange={setSortBy}
                      align="right"
                      leadingIcon={
                        <ArrowUpDown
                          className="size-3.5 shrink-0 text-ink-muted"
                          aria-hidden="true"
                        />
                      }
                      options={[
                        { value: 'RISK_FIRST', label: 'Perlu Dicek Dulu' },
                        { value: 'NEWEST', label: 'Terbaru' },
                        { value: 'HIGHEST_AMOUNT', label: 'Nominal Tertinggi' },
                      ]}
                    />
                  </div>
                </div>
              </div>

              {hasActiveFilters && (
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-ink-muted tabular-nums">
                    Menampilkan {filteredChats.length} dari {chats.length} pesanan
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setFilter('ALL')
                      setSearchQuery('')
                    }}
                    className="font-semibold text-accent hover:text-accent-hover underline"
                  >
                    Reset Filter
                  </button>
                </div>
              )}
            </div>

            {!isLoading && filteredChats.length === 0 ? (
              <div role="status" className="px-6 py-10 text-left space-y-2">
                <p className="text-base font-bold text-ink">
                  Tidak ada pesanan yang cocok dengan filter ini.
                </p>
                <p className="text-sm text-ink-muted">
                  Coba ubah status filter atau hapus kata pencarian Anda.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-hairline overflow-hidden rounded-b-[20px] sm:rounded-b-[22px]">
                {filteredChats.map((chat, idx) => {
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
                      key={`${filter}-${sortBy}-${chat.id}`}
                      style={{ '--stagger-i': Math.min(idx, 8) } as CSSProperties}
                      className={`t-stagger-item p-4 sm:p-5 transition-colors ${isHold ? 'bg-risk-bg/40 hover:bg-risk-bg/55' : 'hover:bg-canvas/55'
                        }`}
                    >
                      <div className="space-y-3">
                        {/* Row 1: Clean Customer Identity + Nominal Right-Aligned (Instant Bank/Chat Scan) */}
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <span
                              aria-hidden="true"
                              className={`flex size-10 shrink-0 items-center justify-center rounded-full text-xs font-bold ${isHold
                                ? 'border border-risk-border bg-risk-bg text-risk'
                                : 'border border-hairline bg-canvas text-ink'
                                }`}
                            >
                              {getInitials(chat.sender_display_name)}
                            </span>
                            <div className="min-w-0">
                              <p className="truncate text-sm sm:text-base font-bold text-ink leading-tight">
                                {cleanName}
                              </p>
                              <p className="mt-0.5 text-[11px] font-medium text-ink-muted tabular-nums">
                                {formatShortTime(chat.received_at)} ·{' '}
                                {chat.source_channel === 'META_WA'
                                  ? 'WhatsApp'
                                  : 'Simulator'}
                              </p>
                            </div>
                          </div>

                          <div className="shrink-0 text-right tabular-nums">
                            <p
                              className={`text-sm sm:text-base font-bold leading-tight ${isHold
                                ? 'text-risk'
                                : chat.processing_status === 'ALLOCATED'
                                  ? 'text-safe'
                                  : 'text-ink'
                                }`}
                            >
                              {claimed ? formatIdr(claimed) : 'Belum terbaca'}
                            </p>
                            <span
                              className={`mt-1 inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold ${status.badgeClass}`}
                            >
                              {status.label}
                            </span>
                          </div>
                        </div>

                        {/* Row 2: Clean Order Message Excerpt + Anomaly Alert */}
                        <p className="text-xs sm:text-sm leading-relaxed text-ink-muted line-clamp-2 sm:line-clamp-none">
                          {chat.message_text}
                        </p>

                        {anomalyNote && (
                          <p className="flex items-start gap-2 rounded-[12px] border border-risk-border bg-surface px-3 py-2 text-xs font-semibold text-risk">
                            <AlertTriangle
                              className="mt-0.5 size-3.5 shrink-0"
                              aria-hidden="true"
                            />
                            <span>{anomalyNote}</span>
                          </p>
                        )}

                        {/* Row 3: Thumb-Ready 48px Action Row (8px gap) */}
                        {(chat.has_receipt_image || isHold) && (
                          <div className="flex items-center gap-2 pt-0.5">
                            {chat.has_receipt_image && (
                              <button
                                type="button"
                                onClick={() => void openReceiptModal(chat.id)}
                                className="t-press inline-flex min-h-12 sm:min-h-10 flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-full border border-hairline bg-canvas px-4 text-xs font-semibold text-ink hover:border-ink whitespace-nowrap"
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
                                className="t-press inline-flex min-h-12 sm:min-h-10 flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-full bg-ink px-4 text-xs font-semibold text-white hover:bg-ink-hover no-underline whitespace-nowrap"
                              >
                                <span>Putuskan Sekarang</span>
                                <ArrowRight className="size-3.5" strokeWidth={1.8} aria-hidden="true" />
                              </Link>
                            )}
                          </div>
                        )}
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>
        </>
      )}

      {/* 5. Receipt Preview Modal */}
      {modalChatId && (
        <div
          className="t-modal-backdrop fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-ink/50 p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] sm:p-4 backdrop-blur-[2px]"
          onClick={() => setModalChatId(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="receipt-modal-title"
            onClick={(e) => e.stopPropagation()}
            className="t-modal-surface w-full max-w-md max-h-[88dvh] overflow-y-auto rounded-[22px] border border-hairline bg-surface shadow-modal text-left"
          >
            <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-hairline bg-surface px-5 sm:px-6 py-4">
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
                className="t-press inline-flex size-11 items-center justify-center rounded-full border border-hairline bg-canvas text-ink hover:border-ink"
              >
                <X className="size-4" strokeWidth={1.9} aria-hidden="true" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              {modalLoading && <ReceiptModalSkeleton />}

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
      {/* 6. Mobile & Tablet Floating "+" Speed-Dial Button (Portaled to body so always viewport-fixed during scroll, only on /pesanan) */}
      {!showForm &&
        typeof document !== 'undefined' &&
        createPortal(
          <>
            {fabMenuOpen && (
              <div
                aria-hidden="true"
                onClick={() => setFabMenuOpen(false)}
                className="t-modal-backdrop fixed inset-0 z-30 bg-ink/20 backdrop-blur-[1px] lg:hidden"
              />
            )}

            <div
              aria-label="Menu Cepat Pesanan"
              className="fixed right-4 bottom-[calc(5.25rem+env(safe-area-inset-bottom,0px))] z-40 flex flex-col items-end gap-2 lg:hidden"
            >
              {fabMenuOpen && (
                <div
                  style={{ '--t-origin': 'bottom right' } as CSSProperties}
                  className="t-origin-menu flex flex-col items-end gap-2 pb-1"
                >
                  <Link
                    to="/persetujuan"
                    onClick={() => setFabMenuOpen(false)}
                    style={{ '--stagger-i': 0 } as CSSProperties}
                    className="t-stagger-item t-press inline-flex min-h-12 items-center gap-2 rounded-full border border-risk-border bg-surface px-4 text-xs font-bold text-risk shadow-[0_12px_28px_rgba(15,23,42,0.18)] no-underline whitespace-nowrap"
                  >
                    <span>
                      {pendingCount > 0
                        ? `Perlu Putusan (${pendingCount})`
                        : 'Meja Putusan'}
                    </span>
                    <ArrowRight
                      className="size-3.5 shrink-0"
                      strokeWidth={2.1}
                      aria-hidden="true"
                    />
                  </Link>

                  <button
                    type="button"
                    onClick={() => {
                      setFabMenuOpen(false)
                      setShowForm(true)
                    }}
                    style={{ '--stagger-i': 1 } as CSSProperties}
                    className="t-stagger-item t-press inline-flex min-h-12 items-center gap-2 rounded-full border border-hairline bg-surface px-4 text-xs font-bold text-ink shadow-[0_12px_28px_rgba(15,23,42,0.18)] whitespace-nowrap"
                  >
                    <Send
                      className="size-3.5 shrink-0 text-accent"
                      strokeWidth={2.1}
                      aria-hidden="true"
                    />
                    <span>Tambah Pesan Uji</span>
                  </button>
                </div>
              )}

              <button
                type="button"
                aria-label={
                  fabMenuOpen ? 'Tutup menu cepat' : 'Buka menu cepat pesanan'
                }
                aria-expanded={fabMenuOpen}
                onClick={() => setFabMenuOpen((prev) => !prev)}
                className={`t-press relative inline-flex size-14 items-center justify-center rounded-full text-white shadow-[0_14px_32px_rgba(15,23,42,0.34)] ${fabMenuOpen ? 'bg-accent' : 'bg-ink hover:bg-ink-hover'
                  }`}
              >
                <Plus
                  className={`size-6 transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${fabMenuOpen ? 'rotate-45' : 'rotate-0'
                    }`}
                  strokeWidth={2.3}
                  aria-hidden="true"
                />
                {!fabMenuOpen && pendingCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex min-w-5 items-center justify-center rounded-full bg-risk px-1.5 text-[10px] font-bold leading-5 text-white ring-2 ring-canvas tabular-nums">
                    {pendingCount > 9 ? '9+' : pendingCount}
                  </span>
                )}
              </button>
            </div>
          </>,
          document.body,
        )}
    </div>
  )
}
