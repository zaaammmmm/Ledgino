import { ChevronDown, KeyRound, RotateCcw } from 'lucide-react'
import { AgentTracePanel } from '@/features/dashboard/agent-trace/AgentTracePanel'
import type { AgentRunSummary, ScenarioTag } from '@/types/api'

const SCENARIO_OPTIONS: Array<{ value: ScenarioTag; label: string }> = [
  { value: 'SCENARIO_A', label: 'Skenario A: Defisit Semu (Sabtu Pagi)' },
  { value: 'SCENARIO_B', label: 'Skenario B: Kuota Kurang (Reschedule)' },
  { value: 'SCENARIO_C', label: 'Skenario C: Klaim Ulang Struk' },
]

interface JuryTechnicalDrawerProps {
  open: boolean
  onToggle: () => void
  selectedScenario: ScenarioTag
  onScenarioChange: (scenario: ScenarioTag) => void
  latestRun: AgentRunSummary | null
  isResetting: boolean
  isAgentBusy: boolean
  onResetScenario: (scenario: ScenarioTag) => void
  judgeCodeDraft: string
  onJudgeCodeDraftChange: (value: string) => void
  onSaveJudgeCode: () => void
  onReloadWorkspace: () => void
}

export function JuryTechnicalDrawer({
  open,
  onToggle,
  selectedScenario,
  onScenarioChange,
  latestRun,
  isResetting,
  isAgentBusy,
  onResetScenario,
  judgeCodeDraft,
  onJudgeCodeDraftChange,
  onSaveJudgeCode,
  onReloadWorkspace,
}: JuryTechnicalDrawerProps) {
  return (
    <section
      aria-labelledby="jury-drawer-heading"
      className="overflow-hidden rounded-[14px] border border-hairline bg-surface"
    >
      <button
        type="button"
        id="jury-drawer-heading"
        aria-expanded={open}
        aria-controls="jury-drawer-content"
        onClick={onToggle}
        className="flex min-h-14 w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-subtle/60"
      >
        <div className="space-y-0.5">
          <span className="block text-sm sm:text-base font-semibold text-ink">
            Detail Teknis (untuk Juri)
          </span>
          <span className="block text-xs text-ink-muted tabular-nums">
            Skenario: {selectedScenario} · Langkah:{' '}
            {latestRun?.steps_taken ?? 0} / 6 · Token:{' '}
            {(latestRun?.total_tokens ?? 0).toLocaleString('id-ID')}
          </span>
        </div>
        <ChevronDown
          className={`size-5 shrink-0 text-ink-muted transition-transform duration-200 ${
            open ? 'rotate-180' : ''
          }`}
          strokeWidth={1.75}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          id="jury-drawer-content"
          className="t-collapse-in border-t border-hairline bg-canvas p-4 sm:p-5 space-y-5"
        >
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-[14px] border border-hairline bg-surface p-4 space-y-3">
              <label
                htmlFor="scenario-select"
                className="block text-sm font-semibold text-ink"
              >
                Skenario Uji &amp; Reset Demo
              </label>
              <div className="flex flex-wrap gap-2">
                <select
                  id="scenario-select"
                  value={selectedScenario}
                  onChange={(e) =>
                    onScenarioChange(e.target.value as ScenarioTag)
                  }
                  className="min-h-11 flex-1 min-w-44 rounded-[10px] border border-input-border bg-surface px-3 py-2 text-sm text-ink"
                >
                  {SCENARIO_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={isResetting || isAgentBusy}
                  onClick={() => onResetScenario(selectedScenario)}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-[10px] border border-input-border bg-canvas px-4 py-2 text-sm font-semibold text-ink hover:bg-subtle disabled:opacity-60"
                >
                  <RotateCcw
                    className="size-4 shrink-0"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <span>{isResetting ? 'Mereset...' : 'Reset Demo'}</span>
                </button>
              </div>
            </div>

            <div className="rounded-[14px] border border-hairline bg-surface p-4 space-y-3">
              <label
                htmlFor="judge-code-input"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink"
              >
                <KeyRound
                  className="size-4 text-accent"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <span>Kode Akses Juri (X-Judge-Code)</span>
              </label>
              <div className="flex gap-2">
                <input
                  id="judge-code-input"
                  type="password"
                  value={judgeCodeDraft}
                  onChange={(e) => onJudgeCodeDraftChange(e.target.value)}
                  placeholder="Masukkan JUDGE_ACCESS_CODE"
                  className="min-h-11 min-w-0 flex-1 rounded-[10px] border border-input-border bg-surface px-3 py-2 text-sm text-ink"
                />
                <button
                  type="button"
                  onClick={onSaveJudgeCode}
                  className="min-h-11 shrink-0 rounded-[10px] border border-input-border bg-canvas px-4 py-2 text-sm font-semibold text-ink hover:bg-subtle"
                >
                  Simpan
                </button>
              </div>
            </div>
          </div>

          <AgentTracePanel
            key={latestRun?.id ?? 'no-run'}
            run={latestRun}
            onReloadWorkspace={onReloadWorkspace}
          />
        </div>
      )}
    </section>
  )
}
