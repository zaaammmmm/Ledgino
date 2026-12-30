import { ArrowRight, Pause, Play } from 'lucide-react'
import { HERO_BRIEFS } from './heroData'
import type { HeroBrief } from './heroData'

const TONE_TEXT: Record<HeroBrief['tone'], string> = {
  risk: 'text-risk',
  safe: 'text-safe',
  wait: 'text-wait',
  info: 'text-info',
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
    <div
      data-reveal
      className="order-3 lg:z-10 lg:order-none lg:col-[1/span_5] lg:row-[3/4] lg:max-w-[380px] lg:self-end lg:p-5 xl:col-[1/span_4]"
    >
      <article
        aria-live="polite"
        aria-label="Slip rekonsiliasi buku kas"
        onMouseEnter={() => onHoverChange(true)}
        onMouseLeave={() => onHoverChange(false)}
        className="overflow-hidden rounded-[18px] border border-hairline bg-surface shadow-[0_12px_30px_rgba(15,23,42,0.08)]"
      >
        {/* Minimal top bar: step + status on left, subtle progress segments + pause on right */}
        <div className="flex items-center justify-between gap-3 border-b border-hairline px-4 py-2.5 tabular-nums">
          <p className="flex items-center gap-2 text-xs font-medium">
            <span className="text-ink-muted">
              {String(briefIndex + 1).padStart(2, '0')}/
              {String(HERO_BRIEFS.length).padStart(2, '0')}
            </span>
            <span aria-hidden="true" className="text-ink/25">
              ·
            </span>
            <span className={`font-semibold ${TONE_TEXT[activeBrief.tone]}`}>
              {activeBrief.tag.charAt(0) +
                activeBrief.tag.slice(1).toLowerCase()}
            </span>
          </p>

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
                  className="relative flex h-5 w-3.5 items-center"
                >
                  <span className="relative block h-[3px] w-full overflow-hidden rounded-full bg-ink/15">
                    {idx === briefIndex && (
                      <span
                        key={`seg-${briefIndex}`}
                        data-paused={tickerPaused ? 'true' : undefined}
                        className="hero-ticker-bar absolute inset-0 origin-left rounded-full bg-ink"
                      />
                    )}
                    {idx < briefIndex && (
                      <span className="absolute inset-0 rounded-full bg-ink/50" />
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
              className="t-press inline-flex size-6 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-canvas hover:text-ink"
            >
              {isPaused ? (
                <Play className="size-3" strokeWidth={2} aria-hidden="true" />
              ) : (
                <Pause className="size-3" strokeWidth={2} aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Clean 2-column Klaim Struk vs Mutasi Bank comparison */}
        <div key={`brief-${briefIndex}`} className="animate-tab-swap">
          <div className="grid grid-cols-2 divide-x divide-hairline tabular-nums">
            <div className="px-4 py-3">
              <p className="text-[11px] font-medium text-ink-muted">
                Klaim struk
              </p>
              <p className="mt-0.5 font-display text-base font-semibold tracking-[-0.02em] text-ink">
                {activeBrief.claimAmount}
              </p>
              <p className="mt-0.5 text-xs text-ink-muted">
                {activeBrief.claimDetail}
              </p>
            </div>

            <div className="px-4 py-3">
              <p className="text-[11px] font-medium text-ink-muted">
                Mutasi bank
              </p>
              <p
                className={`mt-0.5 font-display text-base font-semibold tracking-[-0.02em] ${TONE_TEXT[activeBrief.tone]}`}
              >
                {activeBrief.bankResult}
              </p>
              <p className="mt-0.5 text-xs text-ink-muted">
                {activeBrief.bankDetail}
              </p>
            </div>
          </div>

          {/* Single quiet verdict row */}
          <div className="flex items-center justify-between gap-2 border-t border-hairline px-4 py-2.5 text-xs">
            <span className="truncate font-medium text-ink">
              {activeBrief.verdict}
            </span>
            <a
              href="#cara-kerja"
              className="inline-flex shrink-0 items-center gap-1 font-semibold text-accent hover:text-accent-hover"
            >
              <span>Uji</span>
              <ArrowRight className="size-3.5" strokeWidth={2} aria-hidden="true" />
            </a>
          </div>
        </div>
      </article>
    </div>
  )
}
