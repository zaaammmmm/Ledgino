import { useEffect } from 'react'
import { ArrowDownLeft, CheckCircle2, Clock3 } from 'lucide-react'
import {
  formatIdr,
  formatShortTime,
  formatSlotLabel,
} from '../components/DashboardBento/helpers'
import { useWorkspace } from '../context/workspace-context'

export function StockBankPage() {
  const { workspace, isLoading, errorMessage, refreshWorkspace } =
    useWorkspace()

  useEffect(() => {
    document.title = 'Kuota & Uang | Ledgino'
    return () => {
      document.title = 'Ledgino'
    }
  }, [])

  const stocks = workspace?.stocks ?? []
  const mutations = workspace?.mutations ?? []
  const totalIncomingIdr = mutations.reduce((sum, m) => sum + m.amount_idr, 0)

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-[clamp(1.5rem,2.2vw,1.875rem)] font-bold leading-tight tracking-[-0.02em] text-ink">
          Kuota &amp; Uang Masuk
        </h1>
        <p className="text-sm text-ink-muted">
          Pantau sisa porsi masak tiap jadwal dan daftar uang transfer yang
          masuk ke rekening.
        </p>
      </header>

      {isLoading && !workspace && (
        <div
          aria-live="polite"
          className="rounded-[14px] border border-hairline bg-surface px-4 py-3 text-sm text-ink-muted"
        >
          Memuat sisa kuota dan catatan uang masuk...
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

      {/* 1. Papan Kuota Masak (Visual Progress Cards) */}
      <section aria-labelledby="stocks-heading" className="space-y-3.5">
        <h2 id="stocks-heading" className="text-lg font-bold text-ink">
          Papan Kuota Masak
        </h2>

        {stocks.length === 0 ? (
          <div
            role="status"
            className="rounded-[18px] border border-hairline bg-surface px-6 py-10 text-center text-sm text-ink-muted"
          >
            Belum ada jadwal masak aktif saat ini.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {stocks.map((stock) => {
              const ratio =
                stock.quota_total > 0
                  ? Math.min(
                      100,
                      Math.round(
                        (stock.quota_allocated / stock.quota_total) * 100,
                      ),
                    )
                  : 0
              const isFull = stock.quota_remaining <= 0
              return (
                <article
                  key={stock.id}
                  className="rounded-[18px] border border-hairline bg-surface p-5 space-y-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="inline-block rounded-[6px] bg-subtle px-2.5 py-0.5 text-xs font-semibold text-ink">
                        {formatSlotLabel(stock.po_slot)}
                      </span>
                      <h3 className="mt-1.5 text-lg font-bold text-ink">
                        {stock.menu_name}
                      </h3>
                      <p className="text-xs font-medium text-ink-muted tabular-nums">
                        {formatIdr(stock.unit_price_idr)} per box
                      </p>
                    </div>

                    <div className="text-right tabular-nums">
                      <p
                        className={`font-display text-2xl font-bold leading-none ${
                          isFull ? 'text-wait' : 'text-accent'
                        }`}
                      >
                        {stock.quota_remaining}
                      </p>
                      <p className="mt-1 text-xs font-medium text-ink-muted">
                        box tersisa
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="h-3.5 w-full overflow-hidden rounded-full bg-subtle">
                      <div
                        className={`h-full rounded-full transition-[width] duration-[420ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                          isFull ? 'bg-wait' : 'bg-accent'
                        }`}
                        style={{ width: `${ratio}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-xs font-semibold tabular-nums text-ink-muted">
                      <span>Terisi {stock.quota_allocated} box</span>
                      <span>Kapasitas {stock.quota_total} box</span>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </section>

      {/* 2. Riwayat Uang Masuk ala M-Banking (Vertical Mobile Cards, Zero Horizontal Scroll) */}
      <section aria-labelledby="mutations-heading" className="space-y-3.5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="mutations-heading" className="text-lg font-bold text-ink">
            Riwayat Uang Masuk (Rekening)
          </h2>
          <p className="text-sm font-bold tabular-nums text-safe">
            Total: {formatIdr(totalIncomingIdr)}
          </p>
        </div>

        {mutations.length === 0 ? (
          <div
            role="status"
            className="rounded-[18px] border border-hairline bg-surface px-6 py-10 text-center text-sm text-ink-muted"
          >
            Belum ada catatan transfer masuk di rekening.
          </div>
        ) : (
          <ul className="divide-y divide-hairline overflow-hidden rounded-[18px] border border-hairline bg-surface">
            {mutations.map((m) => {
              const isClaimed = m.claimed_by_chat_id !== null
              return (
                <li
                  key={m.id}
                  className="flex items-center gap-3.5 p-4 sm:p-5 transition-colors hover:bg-canvas/60"
                >
                  <span
                    aria-hidden="true"
                    className="flex size-11 shrink-0 items-center justify-center rounded-full bg-safe-bg text-safe"
                  >
                    <ArrowDownLeft className="size-5" strokeWidth={2} />
                  </span>

                  <div className="min-w-0 flex-1 space-y-0.5">
                    <p className="truncate text-sm sm:text-base font-bold text-ink">
                      {m.raw_description || m.sender_bank_name}
                    </p>
                    <p className="truncate text-xs text-ink-muted">
                      {m.sender_bank_name} · {formatShortTime(m.mutation_time)}
                    </p>
                    <p className="font-mono text-[11px] text-ink-muted">
                      {m.reference_code}
                    </p>
                  </div>

                  <div className="shrink-0 text-right space-y-1.5">
                    <p className="font-display text-base sm:text-lg font-bold tabular-nums text-safe">
                      +{formatIdr(m.amount_idr)}
                    </p>
                    <span
                      className={`inline-flex items-center gap-1 rounded-[6px] border px-2 py-0.5 text-[11px] font-semibold ${
                        isClaimed
                          ? 'border-safe-border bg-safe-bg text-safe'
                          : 'border-wait-border bg-wait-bg text-wait'
                      }`}
                    >
                      {isClaimed ? (
                        <CheckCircle2 className="size-3" strokeWidth={2} aria-hidden="true" />
                      ) : (
                        <Clock3 className="size-3" strokeWidth={2} aria-hidden="true" />
                      )}
                      <span>{isClaimed ? 'Sudah Dipakai' : 'Belum Dipakai'}</span>
                    </span>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </div>
  )
}
