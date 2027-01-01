import { useEffect, useMemo, useRef } from 'react'
import gsap from 'gsap'
import { Radio } from 'lucide-react'
import type {
  AgentRunSummary,
  IncomingChatSummary,
  PendingApproval,
  ScenarioTag,
} from '@/types/api'
import { useAgentTraceStream } from '@/hooks/useAgentTraceStream'
import { FirstLoginCheckConsole } from './FirstLoginCheckConsole'
import { RealtimeOrderLists } from './RealtimeOrderLists'

interface OrderFlowBoardProps {
  run: AgentRunSummary | null
  chats: IncomingChatSummary[]
  pendingApprovals: PendingApproval[]
  goalPrompt: string
  onGoalPromptChange: (value: string) => void
  isStarting: boolean
  autoRunEnabled: boolean
  isUpdatingAutoRun: boolean
  onToggleAutoRun: (enabled: boolean) => void
  onRunPrompt: (prompt?: string) => void
  onReloadWorkspace: () => void
  isJury: boolean
  selectedScenario: ScenarioTag
  onScenarioChange: (scenario: ScenarioTag) => void
  isResetting: boolean
  onResetScenario: (scenario: ScenarioTag) => void
  judgeCodeDraft: string
  onJudgeCodeDraftChange: (value: string) => void
  onSaveJudgeCode: () => void
}

const DEFAULT_CHECK_PROMPT =
  'Periksa semua pesanan masuk, cocokkan foto bukti transfer ke mutasi e-wallet, dan tahan struk yang selisih atau tidak cocok.'

export function OrderFlowBoard({
  run,
  chats,
  pendingApprovals,
  goalPrompt,
  onGoalPromptChange,
  isStarting,
  autoRunEnabled,
  isUpdatingAutoRun,
  onToggleAutoRun,
  onRunPrompt,
  onReloadWorkspace,
  isJury,
  selectedScenario,
  onScenarioChange,
  isResetting,
  onResetScenario,
  judgeCodeDraft,
  onJudgeCodeDraftChange,
  onSaveJudgeCode,
}: OrderFlowBoardProps) {
  const {
    events,
    lastEventId,
    replanTriggered,
    connectionState,
    errorMessage: streamError,
    reconnect,
  } = useAgentTraceStream({
    runId: run?.id ?? null,
    runStatus: run?.run_status ?? null,
    initialEvents: run?.trace_events ?? [],
    initialReplanTriggered: run?.replan_triggered ?? false,
    onRunFinished: onReloadWorkspace,
  })

  const sectionRef = useRef<HTMLDivElement>(null)
  const isBusy = isStarting || run?.run_status === 'RUNNING'

  const priorityOrders = useMemo(
    () =>
      chats.filter(
        (c) =>
          c.processing_status === 'HOLD_VERIFICATION' ||
          c.processing_status === 'AWAITING_APPROVAL',
      ),
    [chats],
  )

  const verifiedOrders = useMemo(
    () =>
      chats.filter(
        (c) =>
          c.processing_status === 'ALLOCATED' ||
          c.processing_status === 'RESCHEDULE_OFFERED',
      ),
    [chats],
  )

  const unreadOrdersCount = useMemo(
    () =>
      chats.filter(
        (c) =>
          c.processing_status === 'UNPROCESSED' ||
          c.processing_status === 'PROCESSING',
      ).length,
    [chats],
  )

  const pendingCount = pendingApprovals.filter(
    (p) => p.approval_status === 'PENDING',
  ).length

  useEffect(() => {
    const el = sectionRef.current
    if (!el) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduced) return

    const ctx = gsap.context(() => {
      const items = el.querySelectorAll('[data-priority-item]')
      if (items.length === 0) return
      gsap.fromTo(
        items,
        { y: 10, opacity: 0.45 },
        { y: 0, opacity: 1, duration: 0.42, stagger: 0.05, ease: 'power3.out' },
      )
    }, sectionRef)

    return () => ctx.revert()
  }, [chats, events.length])

  function handleSubmitCheck() {
    if (isBusy) return
    onRunPrompt(goalPrompt.trim() || DEFAULT_CHECK_PROMPT)
  }

  return (
    <section
      ref={sectionRef}
      aria-label="Pemeriksaan Otomatis dan Pesanan Prioritas"
      className="space-y-4 lg:space-y-6 text-left"
    >
      <div className="flex flex-col gap-2.5 rounded-[16px] border border-hairline bg-surface p-3 sm:flex-row sm:items-center sm:justify-between sm:rounded-none sm:border-0 sm:bg-transparent sm:p-0">
        <div className="flex items-start gap-2 text-xs font-semibold leading-snug text-ink-muted sm:items-center">
          <Radio
            className={`mt-0.5 size-3.5 shrink-0 sm:mt-0 ${
              autoRunEnabled ? 'text-safe' : 'text-accent'
            }`}
            aria-hidden="true"
          />
          <span>
            {autoRunEnabled
              ? 'Mode Real-Time · Pesanan masuk otomatis diproses agen'
              : 'Mode Manual · Agen berjalan saat Anda menekan tombol periksa'}
          </span>
        </div>

        <div
          role="group"
          aria-label="Pilih mode pemeriksaan agen"
          className="grid w-full grid-cols-2 rounded-full border border-hairline bg-canvas p-1 sm:inline-flex sm:w-auto sm:bg-surface"
        >
          <button
            type="button"
            disabled={isUpdatingAutoRun}
            aria-pressed={!autoRunEnabled}
            onClick={() => onToggleAutoRun(false)}
            className={`t-press min-h-11 rounded-full px-3.5 text-xs font-semibold disabled:opacity-60 ${
              !autoRunEnabled
                ? 'bg-ink text-white'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            Manual
          </button>
          <button
            type="button"
            disabled={isUpdatingAutoRun}
            aria-pressed={autoRunEnabled}
            onClick={() => onToggleAutoRun(true)}
            className={`t-press min-h-11 rounded-full px-3.5 text-xs font-semibold disabled:opacity-60 ${
              autoRunEnabled
                ? 'bg-safe text-white'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            Real-Time
          </button>
        </div>
      </div>

      {!autoRunEnabled ? (
        <FirstLoginCheckConsole
          run={run}
          events={events}
          lastEventId={lastEventId}
          replanTriggered={replanTriggered}
          connectionState={connectionState}
          streamError={streamError}
          pendingCount={pendingCount}
          goalPrompt={goalPrompt}
          onGoalPromptChange={onGoalPromptChange}
          isBusy={isBusy}
          onSubmitCheck={handleSubmitCheck}
          onReconnectTrace={reconnect}
          onReloadWorkspace={onReloadWorkspace}
          isJury={isJury}
          selectedScenario={selectedScenario}
          onScenarioChange={onScenarioChange}
          isResetting={isResetting}
          onResetScenario={onResetScenario}
          judgeCodeDraft={judgeCodeDraft}
          onJudgeCodeDraftChange={onJudgeCodeDraftChange}
          onSaveJudgeCode={onSaveJudgeCode}
        />
      ) : (
        <RealtimeOrderLists
          priorityOrders={priorityOrders}
          verifiedOrders={verifiedOrders}
          unreadOrdersCount={unreadOrdersCount}
          totalChatsCount={chats.length}
          pendingCount={pendingCount}
          isBusy={isBusy}
          onRunCheck={handleSubmitCheck}
        />
      )}
    </section>
  )
}
