import { ArrowRight, Pause, Play } from 'lucide-react'
import { HERO_BRIEFS } from './heroData'
import type { HeroBrief } from './heroData'

const TONE_BADGE: Record<HeroBrief['tone'], string> = {
  risk: 'border-risk-border bg-risk-bg text-risk',
  safe: 'border-safe-border bg-safe-bg text-safe',
  wait: 'border-wait-border bg-wait-bg text-wait',
  info: 'border-info-border bg-info-bg text-info',
}

const TONE_TEXT: Record<HeroBrief['tone'], string> = {
  risk: 'text-risk',
  safe: 'text-safe',
  wait: 'text-wait',
  info: 'text-info',
}

const TONE_DOT: Record<HeroBrief['tone'], string> = {
  risk: 'bg-risk',
  safe: 'bg-safe',
  wait: 'bg-wait',
  info: 'bg-info',
}

interface HeroLedgerSlipProps {
  briefIndex: number
  isPaused: boolean
  tickerPaused: boolean
  onSelectBrief: (idx: number) => void
  onTogglePause: () => void
  onHoverChange: (hovered: boolean) => void
}

export function HeroLedgerSlip({
  briefIndex,
  isPaused,
  tickerPaused,
  onSelectBrief,
  onTogglePause,
  onHoverChange,
}: HeroLedgerSlipProps) {
  const activeBrief = HERO_BRIEFS[briefIndex]

  return (
    <div className="order-3 lg:z-10 lg:order-none lg:col-[1/span_5] lg:row-[3/4] lg:max-w-[392px] lg:self-end lg:p-5 xl:col-[1/span_4]">
      <article
        aria-live="polite"
        aria-label="Slip rekonsiliasi buku kas sintetis"
        onMouseEnter={() => onHoverChange(true)}
        onMouseLeave={() => onHoverChange(false)}
        className="relative overflow-hidden border border-hairline bg-surface shadow-[0_12px_28px_rgba(15,23,42,0.07)]"
      >
        {/* Top ledger header strip: slip index, synthetic label, pause control, step tabs */}
        <div className="flex items-center justify-between gap-2 border-b border-hairline bg-canvas px-3.5 py-2">
          <div className="flex items-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-[0.09em] tabular-nums">
            <span className="text-ink">
              SLIP {String(briefIndex + 1).padStart(2, '0')}/
              {String(HERO_BRIEFS.length).padStart(2, '0')}
            </span>
            <span className="border border-hairline bg-surface px-1.5 py-0.5 text-[9px] text-ink-muted">
              DATA SINTETIS
            </span>
          </div>

          <div className="flex items-center gap-2">
            <div
              role="tablist"
              aria-label="Pilih slip rekonsiliasi buku kas"
              className="flex items-center gap-1"
            >
              {HERO_BRIEFS.map((item, idx) => (
                <button
                  key={item.code}
                  type="button"
                  role="tab"
                  aria-selected={idx === briefIndex}
                  aria-label={`Slip ${idx + 1}: ${item.tag}`}
                  onClick={() => onSelectBrief(idx)}
                  className="relative flex h-5 w-4 items-center"
                >
                  <span className="relative block h-[3px] w-full overflow-hidden bg-ink/15">
                    {idx === briefIndex && (
                      <span
                        key={`seg-${briefIndex}`}
                        data-paused={tickerPaused ? 'true' : undefined}
                        className="hero-ticker-bar absolute inset-0 origin-left bg-accent"
                      />
                    )}
                    {idx < briefIndex && (
                      <span className="absolute inset-0 bg-ink" />
                    )}
                  </span>
                </button>
              ))}
            </div>

            <button
              type="button"
              aria-label={isPaused ? 'Lanjutkan rotasi slip' : 'Jeda rotasi slip'}
              aria-pressed={isPaused}
              onClick={onTogglePause}
              className="inline-flex size-6 items-center justify-center border border-hairline bg-surface text-ink-muted transition-colors hover:bg-subtle hover:text-ink"
            >
              {isPaused ? (
                <Play className="size-3" strokeWidth={2} aria-hidden="true" />
              ) : (
                <Pause className="size-3" strokeWidth={2} aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Ledger body: status + ref header, then 2-column Struk vs Mutasi comparison */}
        <div key={`brief-${briefIndex}`} className="animate-tab-swap">
          <div className="flex items-center justify-between gap-2 px-3.5 pt-3 pb-2 font-mono text-[10px] uppercase tracking-[0.07em] tabular-nums">
            <span
              className={`inline-flex items-center gap-1.5 border px-1.5 py-0.5 font-semibold ${TONE_BADGE[activeBrief.tone]}`}
            >
              <span
                aria-hidden="true"
                className={`size-1.5 ${TONE_DOT[activeBrief.tone]}`}
              />
              {activeBrief.tag}
            </span>
            <span className="text-ink-muted">
              {activeBrief.code} · {activeBrief.slot}
            </span>
          </div>

          {/* Double-entry comparison grid: Klaim Struk vs Mutasi Bank */}
          <div className="grid grid-cols-2 divide-x divide-hairline border-y border-hairline bg-canvas/50 tabular-nums">
            <div className="px-3.5 py-2.5">
              <p className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
                Klaim Struk
              </p>
              <p className="mt-0.5 font-display text-[15px] font-semibold tracking-[-0.015em] text-ink">
                {activeBrief.claimAmount}
              </p>
              <p className="mt-0.5 text-[11px] text-ink-muted">
                {activeBrief.claimDetail}
              </p>
            </div>

            <div className="px-3.5 py-2.5">
              <p className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
                Mutasi Bank
              </p>
              <p
                className={`mt-0.5 font-display text-[15px] font-semibold tracking-[-0.015em] ${TONE_TEXT[activeBrief.tone]}`}
              >
                {activeBrief.bankResult}
              </p>
              <p className="mt-0.5 text-[11px] text-ink-muted">
                {activeBrief.bankDetail}
              </p>
            </div>
          </div>

          {/* Verdict & direct simulator jump */}
          <div className="flex items-center justify-between gap-2 px-3.5 py-2 text-[11px]">
            <span className="font-medium text-ink">{activeBrief.verdict}</span>
            <a
              href="#cara-kerja"
              className="inline-flex shrink-0 items-center gap-1 font-mono text-[10px] font-semibold uppercase tracking-[0.06em] text-accent hover:text-accent-hover"
            >
              <span>Uji</span>
              <ArrowRight className="size-3" strokeWidth={2} aria-hidden="true" />
            </a>
          </div>
        </div>
      </article>
    </div>
  )
}
