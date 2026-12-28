import { useEffect, useMemo, useRef } from 'react'
import gsap from 'gsap'
import { ArrowRight, Check, ShieldAlert } from 'lucide-react'
import { Link } from 'react-router-dom'
import type {
  IncomingChatSummary,
  KitchenStock,
  PendingApproval,
} from '../../types/api'
import { formatIdr, formatSlotLabel } from './helpers'

interface QuotaVisualBoardProps {
  stocks: KitchenStock[]
  selectedSlotId: string | null
  onSelectSlot: (id: string) => void
  chats: IncomingChatSummary[]
  pendingApprovals: PendingApproval[]
}

export function QuotaVisualBoard({
  stocks,
  selectedSlotId,
  onSelectSlot,
  chats,
  pendingApprovals,
}: QuotaVisualBoardProps) {
  const slotsGridRef = useRef<HTMLDivElement>(null)
  const safeBarRef = useRef<HTMLDivElement>(null)
  const riskBarRef = useRef<HTMLDivElement>(null)

  const activeStock = useMemo(() => {
    if (stocks.length === 0) return null
    return stocks.find((s) => s.id === selectedSlotId) ?? stocks[0]
  }, [stocks, selectedSlotId])

  const pendingCount = pendingApprovals.filter(
    (p) => p.approval_status === 'PENDING',
  ).length
  const highRiskCount = pendingApprovals.filter(
    (p) => p.approval_status === 'PENDING' && p.risk_level === 'HIGH',
  ).length

  const verifiedRupiah = useMemo(
    () =>
      chats
        .filter(
          (c) =>
            c.processing_status === 'ALLOCATED' ||
            c.processing_status === 'RESCHEDULE_OFFERED',
        )
        .reduce(
          (sum, c) =>
            sum + (c.extracted_receipt_cache?.claimed_amount_idr ?? 0),
          0,
        ),
    [chats],
  )

  const heldRupiah = useMemo(
    () =>
      chats
        .filter((c) => c.processing_status === 'HOLD_VERIFICATION')
        .reduce(
          (sum, c) =>
            sum + (c.extracted_receipt_cache?.claimed_amount_idr ?? 0),
          0,
        ),
    [chats],
  )

  const totalRupiah = Math.max(1, verifiedRupiah + heldRupiah)
  const safePercent = Math.round((verifiedRupiah / totalRupiah) * 100)
  const riskPercent = Math.round((heldRupiah / totalRupiah) * 100)

  const allocatedChatsCount = chats.filter(
    (c) =>
      c.processing_status === 'ALLOCATED' ||
      c.processing_status === 'RESCHEDULE_OFFERED',
  ).length

  useEffect(() => {
    const grid = slotsGridRef.current
    if (!grid) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduced) return

    const cells = grid.querySelectorAll('[data-slot-pill]')
    gsap.fromTo(
      cells,
      { scale: 0.72, opacity: 0.35 },
      {
        scale: 1,
        opacity: 1,
        duration: 0.36,
        stagger: 0.018,
        ease: 'power3.out',
      },
    )
  }, [activeStock?.id, activeStock?.quota_allocated])

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduced) return

    if (safeBarRef.current) {
      gsap.fromTo(
        safeBarRef.current,
        { scaleX: 0 },
        { scaleX: 1, duration: 0.65, ease: 'power3.out' },
      )
    }
    if (riskBarRef.current) {
      gsap.fromTo(
        riskBarRef.current,
        { scaleX: 0 },
        { scaleX: 1, duration: 0.65, delay: 0.08, ease: 'power3.out' },
      )
    }
  }, [verifiedRupiah, heldRupiah])

  const slotTotal = activeStock ? Math.min(activeStock.quota_total, 24) : 0
  const slotAllocated = activeStock
    ? Math.min(slotTotal, activeStock.quota_allocated)
    : 0
  const slotRemaining = activeStock ? activeStock.quota_remaining : 0

  return (
    <section
      aria-label="Kapasitas Loyang dan Arus Kas Visual"
      className="grid grid-cols-1 gap-6 lg:grid-cols-12"
    >
      {/* Left: Wayfarer Tab-Board + Visual Slot Matrix */}
      <div className="flex flex-col justify-between rounded-[22px] border border-hairline bg-surface overflow-hidden lg:col-span-7">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-6 pt-5 pb-4">
          <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.08em] text-ink">
            <span className="wayfarer-star size-3 bg-accent" aria-hidden="true" />
            <span className="text-accent">01</span>
            <span>Kapasitas Loyang Per Jadwal</span>
          </p>
          <Link
            to="/stok"
            className="text-xs font-semibold text-accent hover:text-accent-hover underline"
          >
            Atur Kuota
          </Link>
        </div>

        {/* Wayfarer Tab-Board (Proportional vertical bars per schedule) */}
        {stocks.length > 0 && (
          <div
            role="tablist"
            aria-label="Jadwal Masak PO"
            className="grid border-y border-hairline"
            style={{
              gridTemplateColumns: `repeat(${Math.min(stocks.length, 4)}, minmax(0, 1fr))`,
            }}
          >
            {stocks.slice(0, 4).map((stock, idx) => {
              const isSelected = stock.id === activeStock?.id
              const pct =
                stock.quota_total > 0
                  ? Math.round((stock.quota_allocated / stock.quota_total) * 100)
                  : 0
              return (
                <button
                  key={stock.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => onSelectSlot(stock.id)}
                  className={`flex flex-col items-start gap-2.5 px-4 py-4 text-left transition-colors duration-200 ${
                    idx > 0 ? 'border-l border-hairline' : ''
                  } ${
                    isSelected
                      ? 'bg-ink text-white'
                      : 'bg-surface text-ink hover:bg-canvas'
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span
                      className={`text-xs font-semibold tabular-nums ${
                        isSelected ? 'text-focus-dark' : 'text-ink-muted'
                      }`}
                    >
                      {pct}%
                    </span>
                    {stock.quota_remaining <= 2 && (
                      <span
                        className={`size-2 rounded-full ${
                          isSelected ? 'bg-focus-dark' : 'bg-wait'
                        }`}
                        aria-hidden="true"
                      />
                    )}
                  </div>

                  {/* Proportional vertical bar (DESIGN.md tab-board) */}
                  <div
                    aria-hidden="true"
                    className={`flex h-10 w-5 items-end overflow-hidden rounded-[3px] ${
                      isSelected ? 'bg-white/15' : 'bg-ink/8'
                    }`}
                  >
                    <span
                      className={`w-full rounded-[3px] transition-all duration-500 ${
                        isSelected ? 'bg-focus-dark' : 'bg-ink/35'
                      }`}
                      style={{ height: `${Math.max(8, pct)}%` }}
                    />
                  </div>

                  <div className="min-w-0 w-full">
                    <p className="truncate text-sm font-semibold tracking-[-0.01em]">
                      {formatSlotLabel(stock.po_slot)}
                    </p>
                    <p
                      className={`text-xs tabular-nums ${
                        isSelected ? 'text-white/75' : 'text-ink-muted'
                      }`}
                    >
                      Sisa {stock.quota_remaining} box
                    </p>
                  </div>
                </button>
              )
            })}
          </div>
        )}

        {/* Visual Physical Slot Pills for Selected Schedule */}
        {activeStock && (
          <div className="p-6 space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <h2 className="text-lg font-bold tracking-[-0.02em] text-ink">
                  {activeStock.menu_name}
                </h2>
                <p className="text-xs font-medium text-ink-muted">
                  {formatSlotLabel(activeStock.po_slot)} ·{' '}
                  {formatIdr(activeStock.unit_price_idr)} / box
                </p>
              </div>
              <p className="text-sm font-semibold text-ink tabular-nums">
                {slotRemaining === 0 ? (
                  <span className="text-risk">Loyang Penuh</span>
                ) : (
                  <>
                    Tinggal{' '}
                    <span className="text-accent font-bold">
                      {slotRemaining} slot kosong
                    </span>
                  </>
                )}
              </p>
            </div>

            {/* Tactile Slot Grid: Instantly countable by elderly users */}
            <div
              ref={slotsGridRef}
              aria-label={`Visual ${slotAllocated} box terisi dan ${slotRemaining} slot kosong`}
              className="grid grid-cols-6 sm:grid-cols-9 gap-2"
            >
              {Array.from({ length: slotTotal }).map((_, index) => {
                const isFilled = index < slotAllocated
                return (
                  <div
                    key={index}
                    data-slot-pill=""
                    title={
                      isFilled
                        ? `Box #${index + 1}: Sudah lunas & masuk loyang`
                        : `Box #${index + 1}: Masih kosong`
                    }
                    className={`flex h-10 items-center justify-center rounded-[10px] border text-xs font-semibold tabular-nums transition-colors ${
                      isFilled
                        ? 'border-accent/30 bg-accent text-white'
                        : 'border-dashed border-accent/60 bg-accent-soft/50 text-accent'
                    }`}
                  >
                    {isFilled ? (
                      <Check className="size-3.5" strokeWidth={2.5} aria-hidden="true" />
                    ) : (
                      <span>+{index - slotAllocated + 1}</span>
                    )}
                  </div>
                )
              })}
            </div>

            {/* Clear legend + separated held notice */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs font-medium text-ink-muted">
              <div className="flex flex-wrap items-center gap-4">
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-3 rounded-[4px] bg-accent" aria-hidden="true" />
                  Terisi ({activeStock.quota_allocated})
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="size-3 rounded-[4px] border border-dashed border-accent bg-accent-soft/60"
                    aria-hidden="true"
                  />
                  Kosong ({activeStock.quota_remaining})
                </span>
              </div>

              {pendingCount > 0 && (
                <span className="inline-flex items-center gap-1.5 font-semibold text-risk">
                  <ShieldAlert className="size-3.5 shrink-0" aria-hidden="true" />
                  {pendingCount} ditahan di luar loyang
                </span>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Right: Visual Cashflow & Risk Safety Gauge */}
      <div className="flex flex-col justify-between rounded-[22px] border border-hairline bg-surface p-6 space-y-6 lg:col-span-5">
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.08em] text-ink">
              <span className="wayfarer-star size-3 bg-accent" aria-hidden="true" />
              <span className="text-accent">02</span>
              <span>Uang Masuk &amp; Keamanan</span>
            </p>
            <span className="text-xs font-semibold text-ink-muted tabular-nums">
              {safePercent}% aman
            </span>
          </div>

          <div className="space-y-1">
            <p className="text-xs font-medium text-ink-muted">
              Total transfer cocok di mutasi bank
            </p>
            <p className="font-sans text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-ink tabular-nums">
              {formatIdr(verifiedRupiah)}
            </p>
          </div>

          {/* Segmented Visual Money Bar */}
          <div className="space-y-2.5 pt-1">
            <div className="flex h-4 w-full gap-1.5 overflow-hidden rounded-full bg-canvas p-0.5">
              {verifiedRupiah > 0 && (
                <div
                  ref={safeBarRef}
                  style={{ width: `${safePercent}%` }}
                  className="h-full origin-left rounded-full bg-accent"
                />
              )}
              {heldRupiah > 0 && (
                <div
                  ref={riskBarRef}
                  style={{ width: `${riskPercent}%` }}
                  className="h-full origin-left rounded-full bg-risk"
                />
              )}
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <div className="rounded-[12px] border border-hairline bg-canvas p-3">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-muted">
                  <span className="size-2 rounded-full bg-accent" aria-hidden="true" />
                  Cocok Bank
                </span>
                <p className="mt-1 text-base font-bold text-ink tabular-nums">
                  {allocatedChatsCount} pesanan
                </p>
              </div>

              <div
                className={`rounded-[12px] border p-3 ${
                  heldRupiah > 0
                    ? 'border-risk-border bg-risk-bg'
                    : 'border-hairline bg-canvas'
                }`}
              >
                <span
                  className={`inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] ${
                    heldRupiah > 0 ? 'text-risk' : 'text-ink-muted'
                  }`}
                >
                  <span className="size-2 rounded-full bg-risk" aria-hidden="true" />
                  Ditahan
                </span>
                <p
                  className={`mt-1 text-base font-bold tabular-nums ${
                    heldRupiah > 0 ? 'text-risk' : 'text-ink'
                  }`}
                >
                  {formatIdr(heldRupiah)}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Direct Decision Strip */}
        <div className="border-t border-hairline pt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs font-medium text-ink-muted">
            {highRiskCount > 0
              ? `${highRiskCount} struk perlu Anda periksa sebelum dimasak.`
              : pendingCount > 0
                ? `${pendingCount} pesanan menunggu konfirmasi.`
                : 'Semua mutasi hari ini sudah cocok.'}
          </div>

          <Link
            to={pendingCount > 0 ? '/persetujuan' : '/laporan'}
            className={`inline-flex min-h-11 items-center gap-2 rounded-full px-5 py-2.5 text-xs sm:text-sm font-semibold text-white transition-transform duration-200 hover:-translate-y-0.5 no-underline ${
              highRiskCount > 0
                ? 'bg-risk hover:bg-risk-hover'
                : 'bg-ink hover:bg-ink-hover'
            }`}
          >
            <span>
              {pendingCount > 0 ? `Periksa (${pendingCount})` : 'Lihat Laporan'}
            </span>
            <ArrowRight className="size-4" strokeWidth={1.8} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  )
}
