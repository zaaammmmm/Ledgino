import { ArrowLeft, ArrowRight, Minimize2, X } from 'lucide-react'
import type {
  CoachmarkLayout,
  TourStep,
} from '@/data/dashboard/onboardingTourSteps'

interface TourCoachmarkCardProps {
  step: number
  totalSteps: number
  currentStep: TourStep
  layout: CoachmarkLayout
  onBack: () => void
  onNext: () => void
  onFinish: (returnToDashboard: boolean) => void
  onMinimize: () => void
}

export function TourCoachmarkCard({
  step,
  totalSteps,
  currentStep,
  layout,
  onBack,
  onNext,
  onFinish,
  onMinimize,
}: TourCoachmarkCardProps) {
  const isLast = step === totalSteps - 1

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-labelledby="coachmark-title"
      style={{
        top: `${layout.cardTop}px`,
        left: `${layout.cardLeft}px`,
        width: `${layout.cardWidth}px`,
      }}
      className="pointer-events-auto fixed z-[9992] space-y-3 rounded-[18px] border border-hairline bg-surface p-4 text-left shadow-[0_20px_50px_rgba(15,23,42,0.3)]"
    >
      {layout.arrowSide === 'top' && (
        <span
          aria-hidden="true"
          style={{ left: `${layout.arrowOffset - 7}px` }}
          className="absolute -top-[7px] size-3.5 rotate-45 border-l border-t border-hairline bg-surface"
        />
      )}
      {layout.arrowSide === 'bottom' && (
        <span
          aria-hidden="true"
          style={{ left: `${layout.arrowOffset - 7}px` }}
          className="absolute -bottom-[7px] size-3.5 rotate-45 border-r border-b border-hairline bg-surface"
        />
      )}
      {layout.arrowSide === 'left' && (
        <span
          aria-hidden="true"
          style={{ top: `${layout.arrowOffset - 7}px` }}
          className="absolute -left-[7px] size-3.5 rotate-45 border-l border-b border-hairline bg-surface"
        />
      )}

      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <span className="inline-flex items-center rounded-full bg-accent-soft px-2.5 py-0.5 text-[11px] font-bold text-accent tabular-nums">
            {step + 1} / {totalSteps}
          </span>
          <span className="rounded-full border border-hairline bg-canvas px-2 py-0.5 text-[10px] font-semibold text-ink-muted">
            {currentStep.pageLabel}
          </span>
        </div>
        <div className="flex items-center gap-0.5">
          <button
            type="button"
            aria-label="Perkecil panduan"
            title="Perkecil panduan"
            onClick={onMinimize}
            className="t-press inline-flex size-8 items-center justify-center rounded-full text-ink-muted hover:bg-canvas hover:text-ink"
          >
            <Minimize2 className="size-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Tutup panduan"
            onClick={() => onFinish(false)}
            className="t-press inline-flex size-8 items-center justify-center rounded-full text-ink-muted hover:bg-canvas hover:text-ink"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="space-y-1">
        <h2
          id="coachmark-title"
          className="text-sm sm:text-base font-bold leading-snug text-ink"
        >
          {currentStep.title}
        </h2>
        <p className="text-xs sm:text-sm font-medium leading-relaxed text-ink-muted">
          {currentStep.body}
        </p>
      </div>

      <div className="flex items-center justify-between gap-2 pt-1">
        {step > 0 ? (
          <button
            type="button"
            onClick={onBack}
            className="t-press inline-flex min-h-10 items-center gap-1 rounded-full border border-hairline bg-surface px-3.5 text-xs font-semibold text-ink hover:border-ink/40"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            <span>Kembali</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onFinish(false)}
            className="t-press inline-flex min-h-10 items-center rounded-full px-2.5 text-xs font-semibold text-ink-muted hover:text-ink"
          >
            Lewati
          </button>
        )}

        {isLast ? (
          <button
            type="button"
            onClick={() => onFinish(true)}
            className="t-press inline-flex min-h-10 items-center gap-1.5 rounded-full bg-ink px-4 text-xs font-semibold text-white hover:bg-ink-hover"
          >
            <span>Mulai Pakai</span>
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </button>
        ) : (
          <button
            type="button"
            onClick={onNext}
            className="t-press inline-flex min-h-10 items-center gap-1.5 rounded-full bg-ink px-4 text-xs font-semibold text-white hover:bg-ink-hover"
          >
            <span>Lanjut</span>
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  )
}
