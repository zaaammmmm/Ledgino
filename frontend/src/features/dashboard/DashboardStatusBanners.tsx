import { AlertTriangle, CheckCircle2 } from 'lucide-react'
import type { ScenarioTag } from '@/types/api'

interface ActionMessage {
  type: 'success' | 'error' | 'rate_limit'
  text: string
}

interface DashboardStatusBannersProps {
  isMockMode: boolean
  isDemoAccount: boolean
  errorMessage: string | null
  actionMessage: ActionMessage | null
  selectedScenario: ScenarioTag
  onEnableMockMode: (scenario: ScenarioTag) => void
  onRefreshWorkspace: () => void
}

export function DashboardStatusBanners({
  isMockMode,
  isDemoAccount,
  errorMessage,
  actionMessage,
  selectedScenario,
  onEnableMockMode,
  onRefreshWorkspace,
}: DashboardStatusBannersProps) {
  return (
    <>
      {isMockMode && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2.5 rounded-[14px] border border-info-border bg-info-bg px-4 py-3 text-xs sm:text-sm text-info"
        >
          <p className="font-medium">
            Mode <strong>Data Contoh [DATA SINTETIS DEMO]</strong> aktif.
          </p>
          <button
            type="button"
            onClick={onRefreshWorkspace}
            className="min-h-11 rounded-full border border-info-border bg-surface px-4 py-2 text-xs font-semibold text-ink hover:bg-canvas"
          >
            Sambungkan Server
          </button>
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-risk-border bg-risk-bg px-5 py-4 text-sm text-risk"
        >
          <p className="flex items-start gap-2">
            <AlertTriangle
              className="mt-0.5 size-4 shrink-0"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <span>{errorMessage}</span>
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {isDemoAccount && (
              <button
                type="button"
                onClick={() => onEnableMockMode(selectedScenario)}
                className="min-h-11 rounded-[10px] border border-risk-border bg-surface px-4 py-2 text-xs font-semibold text-risk hover:bg-canvas"
              >
                Lihat Data Contoh
              </button>
            )}
            <button
              type="button"
              onClick={onRefreshWorkspace}
              className="min-h-11 rounded-[10px] bg-risk px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-risk-hover"
            >
              Muat Ulang
            </button>
          </div>
        </div>
      )}

      {actionMessage && actionMessage.type !== 'rate_limit' && (
        <div
          role={actionMessage.type === 'success' ? 'status' : 'alert'}
          aria-live="polite"
          className={`rounded-[14px] border px-4 py-3.5 text-sm space-y-3 ${
            actionMessage.type === 'success'
              ? 'border-safe-border bg-safe-bg text-safe'
              : 'border-risk-border bg-risk-bg text-risk'
          }`}
        >
          <p className="flex items-start gap-2 font-medium">
            {actionMessage.type === 'success' ? (
              <CheckCircle2
                className="mt-0.5 size-4 shrink-0"
                strokeWidth={1.75}
                aria-hidden="true"
              />
            ) : (
              <AlertTriangle
                className="mt-0.5 size-4 shrink-0"
                strokeWidth={1.75}
                aria-hidden="true"
              />
            )}
            <span>{actionMessage.text}</span>
          </p>
        </div>
      )}
    </>
  )
}
