import type { CSSProperties } from 'react'
import { AlertTriangle, ArrowRight, CheckCircle2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import {
  PREVIEW_SCENARIO_A_SLOTS,
  type PreviewOrderSnapshot,
} from '@/data/previewMock'
import type { PreviewShowcaseResponse } from '@/types/api'
import { cleanDisplayName, formatIdr } from '@/lib/previewUtils'

interface PreviewOrderBoardProps {
  data: PreviewShowcaseResponse
  heldOrders: PreviewOrderSnapshot[]
  verifiedOrders: PreviewOrderSnapshot[]
  isFraudHoldFocused: boolean
}

export function PreviewOrderBoard({
  data,
  heldOrders,
  verifiedOrders,
  isFraudHoldFocused,
}: PreviewOrderBoardProps) {
  const fraud = data.sample_fraud_comparison
  const heldPrimary = heldOrders[0]
  const verifiedBoxTotal = verifiedOrders.reduce((sum, o) => sum + o.box_qty, 0)
  const verifiedCashTotal = verifiedOrders.reduce(
    (sum, o) => sum + o.claimed_amount_idr,
    0,
  )
  const secondarySlots = PREVIEW_SCENARIO_A_SLOTS.slice(1)

  return (
    <section
      aria-label="Cuplikan antrean pesanan dan pesan masuk seperti di dashboard"
      className="t-stagger-item grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start lg:gap-6"
      style={{ '--stagger-i': 1 } as CSSProperties}
    >
      {/* Left 7 cols: Priority / Held Order — mirrors RealtimeOrderLists spotlight */}
      <div className="space-y-4 rounded-[20px] border border-risk-border bg-surface p-5 sm:rounded-[22px] sm:p-6 lg:col-span-7">
        <header className="flex flex-col gap-3 border-b border-hairline pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <AlertTriangle
                className="size-4 shrink-0 text-risk"
                strokeWidth={2}
                aria-hidden="true"
              />
              <h2 className="text-base font-bold tracking-[-0.015em] text-ink">
                Perlu Putusan Anda ({heldOrders.length})
              </h2>
            </div>
            <p className="text-xs font-medium leading-relaxed text-ink-muted">
              Pesanan di bawah ditahan 1-per-1 karena bukti transfer tidak cocok
              catatan mutasi e-wallet.
            </p>
          </div>

          <Link
            to="/dashboard"
            className="t-press inline-flex min-h-11 w-full shrink-0 items-center justify-center gap-1.5 rounded-full bg-ink px-4 text-xs font-semibold text-white no-underline hover:bg-ink-hover whitespace-nowrap sm:w-auto"
          >
            <span>Putuskan di Dashboard</span>
            <ArrowRight className="size-3.5" strokeWidth={2} aria-hidden="true" />
          </Link>
        </header>

        {heldPrimary && (
          <div className="space-y-3.5 rounded-[16px] border border-risk-border bg-risk-bg/65 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-bold text-ink">
                  {cleanDisplayName(fraud.sender_display_name)}
                </span>
                <span className="text-xs font-medium text-ink-muted tabular-nums">
                  {fraud.sender_phone_masked}
                </span>
                <span className="rounded-full border border-risk-border bg-surface px-2.5 py-0.5 text-[11px] font-semibold text-risk">
                  Struk Bermasalah
                </span>
              </div>
              <span className="text-xs font-medium text-ink-muted tabular-nums">
                {heldPrimary.source_label} · {heldPrimary.received_clock}
              </span>
            </div>

            <blockquote className="rounded-[12px] border border-hairline bg-surface px-3.5 py-2.5 text-xs sm:text-[13px] leading-relaxed text-ink">
              &ldquo;{heldPrimary.message_text}&rdquo;
            </blockquote>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div
                className={`space-y-1 rounded-[14px] border p-3.5 transition-all duration-300 ${
                  isFraudHoldFocused
                    ? 'border-accent/55 bg-surface shadow-[0_6px_18px_rgba(3,105,161,0.08)]'
                    : 'border-hairline bg-surface'
                }`}
              >
                <span className="block text-[11px] font-semibold text-ink-muted">
                  Klaim Foto Struk · {fraud.claimed_reference_code}
                </span>
                <p className="font-sans text-lg font-bold tracking-[-0.02em] text-ink tabular-nums">
                  {formatIdr(fraud.claimed_amount_idr)}
                </p>
                <p className="text-xs font-medium text-ink-muted">
                  {heldPrimary.box_qty} box · {heldPrimary.menu_slot}
                </p>
              </div>

              <div
                className={`space-y-1 rounded-[14px] border p-3.5 transition-all duration-300 ${
                  isFraudHoldFocused
                    ? 'border-risk bg-surface ring-2 ring-risk/20 shadow-[0_6px_18px_rgba(150,56,62,0.12)]'
                    : 'border-risk-border bg-surface'
                }`}
              >
                <span className="block text-[11px] font-semibold text-risk">
                  Catatan Mutasi Rekening
                </span>
                <p className="font-sans text-lg font-bold tracking-[-0.02em] text-risk tabular-nums">
                  Rp 0 ditemukan
                </p>
                <p className="text-xs leading-relaxed text-ink-muted">
                  {fraud.discrepancy_evidence}
                </p>
              </div>
            </div>

            {heldPrimary.visual_anomaly_note && (
              <p className="text-xs font-medium leading-relaxed text-risk">
                Catatan cek visual: {heldPrimary.visual_anomaly_note}.
              </p>
            )}
          </div>
        )}
      </div>

      {/* Right 5 cols: Verified Orders Ready for Kitchen — mirrors RealtimeOrderLists quiet list */}
      <div className="space-y-4 rounded-[20px] border border-hairline bg-surface p-5 sm:rounded-[22px] sm:p-6 lg:col-span-5">
        <header className="flex items-start justify-between gap-3 border-b border-hairline pb-4">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <CheckCircle2
                className="size-4 shrink-0 text-safe"
                strokeWidth={2}
                aria-hidden="true"
              />
              <h2 className="text-base font-bold tracking-[-0.015em] text-ink">
                Sudah Cocok &amp; Siap Masak ({verifiedOrders.length})
              </h2>
            </div>
            <p className="text-xs font-medium text-ink-muted tabular-nums">
              {verifiedBoxTotal} box valid · +{formatIdr(verifiedCashTotal)} cocok
              e-wallet
            </p>
          </div>
        </header>

        <ul className="divide-y divide-hairline">
          {verifiedOrders.map((order) => (
            <li key={order.id} className="space-y-1.5 py-3 first:pt-0 last:pb-0">
              <div className="flex items-baseline justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-ink">
                    {order.sender_display_name}{' '}
                    <span className="font-medium text-ink-muted tabular-nums">
                      ({order.box_qty} box)
                    </span>
                  </p>
                  <p className="text-[11px] font-medium text-ink-muted tabular-nums">
                    {order.source_label} · {order.received_clock} · Cocok{' '}
                    {order.wallet_label} ({order.claimed_reference_code})
                  </p>
                </div>
                <span className="shrink-0 text-sm font-bold text-accent tabular-nums">
                  {formatIdr(order.claimed_amount_idr)}
                </span>
              </div>
              <p className="text-xs leading-relaxed text-ink-muted">
                &ldquo;{order.message_text}&rdquo;
              </p>
            </li>
          ))}
        </ul>

        <div className="space-y-2 border-t border-hairline pt-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.05em] text-ink-muted">
            Jadwal Kloter Lain di Katalog
          </p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {secondarySlots.map((slot) => (
              <div
                key={slot.po_slot}
                className="flex items-center justify-between gap-2 rounded-[12px] border border-hairline bg-canvas px-3 py-2 text-xs tabular-nums"
              >
                <div className="min-w-0">
                  <p className="truncate font-semibold text-ink">
                    {slot.slot_label}
                  </p>
                  <p className="truncate text-[11px] text-ink-muted">
                    {slot.menu_name}
                  </p>
                </div>
                <span className="shrink-0 font-semibold text-accent">
                  {slot.quota_total - slot.quota_allocated}/{slot.quota_total}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
