import { useState } from 'react'
import { AnimatedCounter } from '../ui/AnimatedCounter'
import { VerificationDeskVisual } from './VerificationDeskVisual'
import { SectionBadge } from './shared/SectionBadge'

const TOTAL_QUOTA = 18

export function VerificationGateSection() {
  const [agentEnabled, setAgentEnabled] = useState(true)

  const validAllocated = agentEnabled ? 17 : 10
  const wastedQuota = agentEnabled ? 0 : 8
  const remainingQuota = TOTAL_QUOTA - validAllocated - wastedQuota

  return (
    <section
      id="alur-verifikasi"
      aria-labelledby="gate-heading"
      className="border-t border-hairline bg-canvas py-16 lg:py-24"
    >
      <div className="mx-auto max-w-[1440px] space-y-8 px-4 sm:px-6 lg:px-8">
        {/* Header split: concise thesis + interactive toggle */}
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-2xl space-y-3">
            <SectionBadge label="Alur Verifikasi" />
            <h2
              id="gate-heading"
              className="font-display text-[clamp(1.75rem,3.2vw,2.65rem)] font-medium leading-[1.1] tracking-[-0.03em] text-ink"
            >
              <span>Agen AI bekerja di belakang. </span>
              <span
                style={{
                  color:
                    'color-mix(in srgb, var(--ink-primary) 50%, transparent)',
                }}
              >
                Keputusan akhir tetap di tangan pemilik.
              </span>
            </h2>
            <p className="max-w-[56ch] text-base leading-relaxed text-ink-muted">
              Agen menyortir foto struk ke mutasi bank dan menyiapkan usulan
              tindakan tanpa pernah memotong kuota sendiri.
            </p>
          </div>

          <div
            role="group"
            aria-label="Bandingkan alur dengan Agen AI Ledgino versus pencatatan manual"
            className="inline-grid grid-cols-2 border border-hairline bg-surface p-1"
          >
            <button
              type="button"
              aria-pressed={agentEnabled}
              onClick={() => setAgentEnabled(true)}
              className={`min-h-11 px-4 py-2 text-xs font-semibold tracking-[0.01em] transition-colors ${
                agentEnabled
                  ? 'bg-ink text-white'
                  : 'text-ink-muted hover:bg-subtle hover:text-ink'
              }`}
            >
              Pakai Agen AI Ledgino
            </button>
            <button
              type="button"
              aria-pressed={!agentEnabled}
              onClick={() => setAgentEnabled(false)}
              className={`min-h-11 px-4 py-2 text-xs font-semibold tracking-[0.01em] transition-colors ${
                !agentEnabled
                  ? 'bg-risk text-white'
                  : 'text-ink-muted hover:bg-subtle hover:text-ink'
              }`}
            >
              Tanpa Agen AI
            </button>
          </div>
        </div>

        {/* Unified frame: Tactile Sorting Desk + Integrated 18-Box Quota Strip */}
        <div className="border border-hairline bg-surface">
          <VerificationDeskVisual agentEnabled={agentEnabled} />

          <div className="space-y-3 border-t border-hairline px-5 py-4 tabular-nums sm:px-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="text-sm font-medium text-ink">
                Kuota Kloter Pagi ({TOTAL_QUOTA} box):{' '}
                <strong className="font-semibold text-safe">
                  <AnimatedCounter value={validAllocated} /> sah
                </strong>
                {' · '}
                <strong className="font-semibold text-risk">
                  <AnimatedCounter value={wastedQuota} /> terbuang
                </strong>
                {' · '}
                <span className="text-ink-muted">
                  <AnimatedCounter value={remainingQuota} /> sisa
                </span>
              </p>

              <div className="flex items-center gap-4 text-xs text-ink-muted">
                <span className="inline-flex items-center gap-1.5">
                  <span aria-hidden="true" className="size-2 bg-safe" />
                  Sah
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span aria-hidden="true" className="size-2 bg-risk" />
                  Terbuang
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    aria-hidden="true"
                    className="size-2 border border-hairline bg-subtle"
                  />
                  Sisa
                </span>
              </div>
            </div>

            <div
              aria-hidden="true"
              className="grid grid-cols-9 gap-1.5 sm:grid-cols-18"
            >
              {Array.from({ length: TOTAL_QUOTA }).map((_, idx) => {
                const tone =
                  idx < validAllocated
                    ? 'bg-safe border-safe'
                    : idx < validAllocated + wastedQuota
                      ? 'bg-risk border-risk'
                      : 'bg-subtle border-hairline'
                return (
                  <div
                    key={idx}
                    className={`h-5 border transition-colors duration-300 ${tone}`}
                  />
                )
              })}
            </div>
          </div>
        </div>

        {/* Minimal 2-column owner decision rules */}
        <div className="grid grid-cols-1 border border-hairline md:grid-cols-2 md:divide-x md:divide-hairline">
          <article
            data-surface="dark"
            className="space-y-2 bg-night p-6 text-on-night sm:p-7"
          >
            <p className="text-xs font-semibold text-rose-300">
              01 · Pesanan rawan
            </p>
            <h3 className="font-display text-lg font-semibold tracking-[-0.02em] text-white">
              Tinjau 1-per-1, tanpa setuju massal
            </h3>
            <p className="max-w-[52ch] text-sm leading-relaxed text-white/75">
              Foto struk dan mutasi bank ditampilkan berdampingan bersama berkas
              bukti PDF agar klaim fiktif tidak pernah lolos ke dapur.
            </p>
          </article>

          <article className="space-y-2 bg-surface p-6 text-ink sm:p-7">
            <p className="text-xs font-semibold text-safe">
              02 · Pesanan sah
            </p>
            <h3 className="font-display text-lg font-semibold tracking-[-0.02em] text-ink">
              Setujui sekaligus dan kunci kuota
            </h3>
            <p className="max-w-[52ch] text-sm leading-relaxed text-ink-muted">
              Pesanan dengan mutasi cocok bisa dikoreksi jumlah box atau catatan
              dapurnya lalu dikunci aman ke antrean masak.
            </p>
          </article>
        </div>
      </div>
    </section>
  )
}
