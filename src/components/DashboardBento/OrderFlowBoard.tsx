import { useEffect, useMemo, useRef } from 'react'
import gsap from 'gsap'
import {
  ArrowUp,
  Building2,
  CheckCircle2,
  Loader2,
  ReceiptText,
  ShieldAlert,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import type {
  AgentRunSummary,
  IncomingChatSummary,
  PendingApproval,
  ScenarioTag,
} from '../../types/api'
import { useAgentTraceStream } from '../AgentTracePanel/use-agent-trace-stream'
import { formatIdr, formatShortTime } from './helpers'

interface OrderFlowBoardProps {
  run: AgentRunSummary | null
  chats: IncomingChatSummary[]
  pendingApprovals: PendingApproval[]
  goalPrompt: string
  onGoalPromptChange: (value: string) => void
  isStarting: boolean
  onRunPrompt: (prompt?: string) => void
  onSelectQuickAction: (scenario: ScenarioTag, prompt: string) => void
  onReloadWorkspace: () => void
}

const QUICK_ACTIONS: Array<{
  scenario: ScenarioTag
  label: string
  prompt: string
}> = [
  {
    scenario: 'SCENARIO_A',
    label: 'Cek Sabtu Pagi',
    prompt:
      'Cek semua pesanan Sabtu Pagi, cocokkan foto struk ke mutasi bank, dan tahan struk yang tidak cocok.',
  },
  {
    scenario: 'SCENARIO_B',
    label: 'Cari Jadwal Pengganti',
    prompt:
      'Cek pesanan Minggu Pagi dan carikan jadwal masak pengganti bila kuota sudah penuh.',
  },
  {
    scenario: 'SCENARIO_C',
    label: 'Cek Struk Ganda',
    prompt:
      'Periksa apakah ada dua pesanan yang memakai foto atau kode transfer yang sama.',
  },
]

export function OrderFlowBoard({
  run,
  chats,
  pendingApprovals,
  goalPrompt,
  onGoalPromptChange,
  isStarting,
  onRunPrompt,
  onSelectQuickAction,
  onReloadWorkspace,
}: OrderFlowBoardProps) {
  const { events } = useAgentTraceStream({
    runId: run?.id ?? null,
    runStatus: run?.run_status ?? null,
    initialReplanTriggered: run?.replan_triggered,
    onRunFinished: onReloadWorkspace,
  })

  const boardRef = useRef<HTMLDivElement>(null)
  const isBusy = isStarting || run?.run_status === 'RUNNING'

  const col1 = useMemo(
    () =>
      chats.filter(
        (c) =>
          c.processing_status === 'UNPROCESSED' ||
          c.processing_status === 'PROCESSING',
      ),
    [chats],
  )
  const col2 = useMemo(
    () =>
      chats.filter(
        (c) =>
          c.processing_status === 'AWAITING_APPROVAL' ||
          c.processing_status === 'HOLD_VERIFICATION',
      ),
    [chats],
  )
  const col3 = useMemo(
    () =>
      chats.filter(
        (c) =>
          c.processing_status === 'ALLOCATED' ||
          c.processing_status === 'RESCHEDULE_OFFERED',
      ),
    [chats],
  )

  const pendingCount = pendingApprovals.filter(
    (p) => p.approval_status === 'PENDING',
  ).length

  useEffect(() => {
    const board = boardRef.current
    if (!board) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduced) return

    const tickets = board.querySelectorAll('[data-ticket]')
    if (tickets.length === 0) return

    gsap.fromTo(
      tickets,
      { y: 12, opacity: 0.4 },
      { y: 0, opacity: 1, duration: 0.45, stagger: 0.04, ease: 'power3.out' },
    )
  }, [chats, events.length])

  const columns: Array<{
    step: number
    code: string
    title: string
    subtitle: string
    items: IncomingChatSummary[]
    icon: typeof ReceiptText
    accentClass: string
  }> = [
    {
      step: 1,
      code: '01',
      title: 'Struk Masuk',
      subtitle: 'Baru diterima dari pelanggan',
      items: col1,
      icon: ReceiptText,
      accentClass: 'text-ink',
    },
    {
      step: 2,
      code: '02',
      title: 'Perlu Putusan',
      subtitle: 'Ditahan / cek mutasi bank',
      items: col2,
      icon: col2.some((c) => c.processing_status === 'HOLD_VERIFICATION')
        ? ShieldAlert
        : Building2,
      accentClass: col2.some((c) => c.processing_status === 'HOLD_VERIFICATION')
        ? 'text-risk'
        : 'text-wait',
    },
    {
      step: 3,
      code: '03',
      title: 'Masuk Loyang',
      subtitle: 'Lunas & siap dimasak',
      items: col3,
      icon: CheckCircle2,
      accentClass: 'text-accent',
    },
  ]

  return (
    <section
      aria-label="Papan Alur Pesanan"
      className="space-y-5"
    >
      {/* Unified Command Bar */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-1">
          <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.08em] text-ink">
            <span className="wayfarer-star size-3 bg-accent" aria-hidden="true" />
            <span className="text-accent">03</span>
            <span>Alur Pesanan Langsung</span>
          </p>
          <p className="text-sm font-medium text-ink-muted">
            Pilih aksi cepat untuk memeriksa foto struk dan mencocokkan mutasi bank.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {QUICK_ACTIONS.map((item) => (
            <button
              key={item.scenario}
              type="button"
              disabled={isBusy}
              onClick={() => onSelectQuickAction(item.scenario, item.prompt)}
              className="min-h-11 rounded-full border border-hairline bg-surface px-4 py-2 text-xs font-semibold text-ink transition-colors hover:border-ink disabled:opacity-50"
            >
              {item.label}
            </button>
          ))}

          <form
            onSubmit={(e) => {
              e.preventDefault()
              if (!isBusy && goalPrompt.trim()) onRunPrompt()
            }}
            className="flex items-center gap-1.5 rounded-full border border-hairline bg-surface p-1 focus-within:ring-2 focus-within:ring-ink"
          >
            <label htmlFor="flow-goal-prompt" className="sr-only">
              Perintah pemeriksaan
            </label>
            <input
              id="flow-goal-prompt"
              type="text"
              value={goalPrompt}
              onChange={(e) => onGoalPromptChange(e.target.value)}
              disabled={isBusy}
              placeholder="Perintah lain..."
              className="h-9 w-36 sm:w-48 bg-transparent px-3 text-xs font-medium text-ink placeholder:text-ink-muted focus:outline-none"
            />
            <button
              type="submit"
              disabled={isBusy || !goalPrompt.trim()}
              aria-label="Jalankan perintah"
              className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-ink text-white transition-colors hover:bg-ink-hover disabled:opacity-40"
            >
              {isBusy ? (
                <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <ArrowUp className="size-3.5" strokeWidth={2} aria-hidden="true" />
              )}
            </button>
          </form>
        </div>
      </div>

      {/* Wayfarer 3-Column Hairline Flow Board */}
      <div
        ref={boardRef}
        className="grid grid-cols-1 divide-y divide-hairline border-y border-hairline bg-surface md:grid-cols-3 md:divide-x md:divide-y-0 rounded-[22px] overflow-hidden border"
      >
        {columns.map((col) => {
          const Icon = col.icon
          return (
            <div key={col.code} className="flex flex-col p-5 space-y-4">
              <header className="flex items-start justify-between gap-2 border-b border-hairline pb-3">
                <div>
                  <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
                    <span className={col.accentClass}>{col.code}</span>
                    <span>·</span>
                    <span>{col.title}</span>
                  </p>
                  <p className="mt-0.5 text-xs text-ink-muted">{col.subtitle}</p>
                </div>
                <span className="inline-flex items-center gap-1 font-display text-xl font-bold tabular-nums text-ink">
                  <Icon
                    className={`size-4 ${col.accentClass}`}
                    strokeWidth={1.8}
                    aria-hidden="true"
                  />
                  {col.items.length}
                </span>
              </header>

              {col.items.length === 0 ? (
                <p className="py-6 text-center text-xs text-ink-muted">
                  Tidak ada antrean di tahap ini.
                </p>
              ) : (
                <ul className="space-y-2">
                  {col.items.map((chat) => {
                    const cleanName = chat.sender_display_name
                      .replace(/\[.*?\]/g, '')
                      .trim()
                    const amount = chat.extracted_receipt_cache?.claimed_amount_idr
                    const isHold = chat.processing_status === 'HOLD_VERIFICATION'

                    return (
                      <li key={chat.id} data-ticket="">
                        <Link
                          to={isHold ? '/persetujuan' : '/pesanan'}
                          className={`block w-full rounded-[12px] border p-3 text-left transition-colors no-underline ${
                            isHold
                              ? 'border-risk-border bg-risk-bg/60 hover:border-risk'
                              : 'border-hairline bg-canvas/50 hover:border-ink/40'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate text-sm font-semibold text-ink">
                              {cleanName}
                            </span>
                            <span className="shrink-0 text-[11px] text-ink-muted tabular-nums">
                              {formatShortTime(chat.received_at)}
                            </span>
                          </div>
                          <div className="mt-1 flex items-center justify-between gap-2">
                            <span
                              className={`text-xs font-semibold tabular-nums ${
                                isHold ? 'text-risk' : 'text-accent'
                              }`}
                            >
                              {amount ? formatIdr(amount) : 'Belum ada nominal'}
                            </span>
                            {isHold && (
                              <span className="text-[11px] font-semibold text-risk">
                                Selisih / Ditahan
                              </span>
                            )}
                          </div>
                        </Link>
                      </li>
                    )
                  })}
                </ul>
              )}

              {col.step === 2 && pendingCount > 0 && (
                <Link
                  to="/persetujuan"
                  className="mt-auto inline-flex min-h-11 items-center justify-center rounded-full bg-risk px-4 py-2 text-xs font-semibold text-white hover:bg-risk-hover no-underline"
                >
                  Putuskan {pendingCount} Pesanan Sekarang
                </Link>
              )}
            </div>
          )
        })}
      </div>
    </section>
  )
}
