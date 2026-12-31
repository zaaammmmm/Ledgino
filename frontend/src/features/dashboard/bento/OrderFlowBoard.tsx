import { useEffect, useMemo, useRef } from 'react'
import gsap from 'gsap'
import { Radio } from 'lucide-react'
import type {
  AgentRunSummary,
  IncomingChatSummary,
  PendingApproval,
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
}: OrderFlowBoardProps) {
  const { events } = useAgentTraceStream({
    runId: run?.id ?? null,
    runStatus: run?.run_status ?? null,
    initialReplanTriggered: run?.replan_triggered,
    onRunFinished: onReloadWorkspace,
  })

  const sectionRef = useRef<HTMLDivElement>(null)
  const isBusy = isStarting || run?.run_status === 'RUNNING'

  const latestEvent = events.at(-1) ?? null
  const activeStep = useMemo(() => {
    if (!isBusy && events.length === 0) return 0
    if (
      latestEvent?.tool_name === 'verify_bank_mutation' ||
      latestEvent?.tool_name === 'check_kitchen_inventory'
    ) {
      return 2
    }
    if (
      latestEvent?.event_type === 'PROPOSAL_QUEUED' ||
      latestEvent?.event_type === 'RUN_FINISHED'
    ) {
      return 3
    }
    return 1
  }, [isBusy, events.length, latestEvent])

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

    const items = el.querySelectorAll('[data-priority-item]')
    if (items.length === 0) return

    gsap.fromTo(
      items,
      { y: 10, opacity: 0.45 },
      { y: 0, opacity: 1, duration: 0.42, stagger: 0.05, ease: 'power3.out' },
    )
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
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-ink-muted">
          <Radio
            className={`size-3.5 shrink-0 ${
              autoRunEnabled ? 'text-safe' : 'text-accent'
            }`}
            aria-hidden="true"
          />
          <span>
            {autoRunEnabled
              ? 'Mode Real-Time · Pesanan masuk otomatis diproses agen'
              : 'Mode Manual · Agen berjalan hanya saat Anda menekan periksa'}
          </span>
        </div>

        <div
          role="group"
          aria-label="Pilih mode pemeriksaan agen"
          className="inline-flex rounded-full border border-hairline bg-surface p-1"
        >
          <button
            type="button"
            disabled={isUpdatingAutoRun}
            aria-pressed={!autoRunEnabled}
            onClick={() => onToggleAutoRun(false)}
            className={`t-press min-h-8 rounded-full px-3 text-[11px] font-semibold disabled:opacity-60 ${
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
            className={`t-press min-h-8 rounded-full px-3 text-[11px] font-semibold disabled:opacity-60 ${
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
          goalPrompt={goalPrompt}
          onGoalPromptChange={onGoalPromptChange}
          isBusy={isBusy}
          activeStep={activeStep}
          onSubmitCheck={handleSubmitCheck}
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
