import { useEffect, useMemo, useRef, useState } from 'react'
import gsap from 'gsap'
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Loader2,
  Radio,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import type {
  AgentRunSummary,
  IncomingChatSummary,
  PendingApproval,
} from '@/types/api'
import { useAgentTraceStream } from '@/features/dashboard/agent-trace/use-agent-trace-stream'
import { formatIdr, formatShortTime } from '@/lib/formatters'

interface OrderFlowBoardProps {
  run: AgentRunSummary | null
  chats: IncomingChatSummary[]
  pendingApprovals: PendingApproval[]
  goalPrompt: string
  onGoalPromptChange: (value: string) => void
  isStarting: boolean
  onRunPrompt: (prompt?: string) => void
  onReloadWorkspace: () => void
}

const DEFAULT_CHECK_PROMPT =
  'Periksa semua pesanan masuk, cocokkan foto bukti transfer ke mutasi e-wallet, dan tahan struk yang selisih atau tidak cocok.'
const AGENT_STATE_KEY = 'ledgino_agent_returning_v1'

type AgentUserState = 'FIRST_LOGIN' | 'REALTIME'

export function OrderFlowBoard({
  run,
  chats,
  pendingApprovals,
  goalPrompt,
  onGoalPromptChange,
  isStarting,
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

  // 2 States: FIRST_LOGIN (user baru login -> Periksa & Tinjau, data belum ada) vs REALTIME (user lama -> langsung Putuskan)
  const [agentState, setAgentState] = useState<AgentUserState>(() => {
    try {
      const saved = localStorage.getItem(AGENT_STATE_KEY)
      if (saved === 'REALTIME') return 'REALTIME'
      if (saved === 'FIRST_LOGIN') return 'FIRST_LOGIN'
    } catch {
      // Ignore storage access errors
    }
    return run !== null && chats.length > 0 ? 'REALTIME' : 'FIRST_LOGIN'
  })

  function switchAgentState(next: AgentUserState) {
    setAgentState(next)
    try {
      localStorage.setItem(AGENT_STATE_KEY, next)
    } catch {
      // Ignore storage access errors
    }
  }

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

  const steps = [
    { num: '01', label: 'Baca Foto Struk' },
    { num: '02', label: 'Cocok Mutasi E-Wallet' },
    { num: '03', label: 'Kunci Kuota Stok' },
  ]

  return (
    <section
      ref={sectionRef}
      aria-label="Pemeriksaan Otomatis dan Pesanan Prioritas"
      className="space-y-4 lg:space-y-6 text-left"
    >
      {/* Compact 2-State Agent Mode Switcher (Baru Login vs Real-Time Aktif) */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-ink-muted">
          <Radio
            className={`size-3.5 shrink-0 ${agentState === 'REALTIME' ? 'text-safe' : 'text-accent'
              }`}
            aria-hidden="true"
          />
          <span>
            {agentState === 'REALTIME'
              ? 'Mode Real-Time · Langsung putuskan pesanan masuk'
              : 'Mode Baru Login · Mulai periksa data pertama Anda'}
          </span>
        </div>

        <div
          role="group"
          aria-label="Pilih state tampilan agen"
          className="inline-flex rounded-full border border-hairline bg-surface p-1"
        >
          <button
            type="button"
            aria-pressed={agentState === 'FIRST_LOGIN'}
            onClick={() => switchAgentState('FIRST_LOGIN')}
            className={`t-press min-h-8 rounded-full px-3 text-[11px] font-semibold ${agentState === 'FIRST_LOGIN'
              ? 'bg-ink text-white'
              : 'text-ink-muted hover:text-ink'
              }`}
          >
            Baru Login
          </button>
          <button
            type="button"
            aria-pressed={agentState === 'REALTIME'}
            onClick={() => switchAgentState('REALTIME')}
            className={`t-press min-h-8 rounded-full px-3 text-[11px] font-semibold ${agentState === 'REALTIME'
              ? 'bg-safe text-white'
              : 'text-ink-muted hover:text-ink'
              }`}
          >
            Real-Time
          </button>
        </div>
      </div>

      {agentState === 'FIRST_LOGIN' ? (
        /* STATE 1: User Baru Login -> Periksa & Tinjau (Data belum ada sebelum diperiksa) */
        <div className="t-panel-swap space-y-4">
          <div
            data-surface="dark"
            data-tour="check-console"
            className="rounded-[20px] sm:rounded-[22px] bg-night p-4 sm:p-7 text-on-night space-y-4 sm:space-y-6"
          >
            <div className="grid grid-cols-1 gap-4 lg:gap-6 lg:grid-cols-12 lg:items-end">
              <div className="space-y-1 sm:space-y-2 lg:col-span-6">
                <p className="text-[11px] sm:text-xs font-semibold uppercase tracking-[0.08em] text-focus-dark">
                  Langkah Pertama · Periksa &amp; Tinjau
                </p>
                <h2 className="font-sans text-lg sm:text-2xl font-bold leading-snug tracking-[-0.02em] text-white">
                  Periksa bukti transfer masuk untuk memulai.
                </h2>
                <p className="hidden sm:block text-sm font-normal leading-relaxed text-on-night-muted">
                  Karena Anda baru masuk, tekan Periksa Struk agar asisten mencocokkan pesanan pertama ke mutasi e-wallet.
                </p>
              </div>

              <div className="flex flex-col gap-3 lg:col-span-6">
                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    if (isBusy) return
                    onRunPrompt(goalPrompt.trim() || DEFAULT_CHECK_PROMPT)
                    switchAgentState('REALTIME')
                  }}
                  className="flex flex-col gap-2 sm:flex-row sm:items-center sm:rounded-full sm:border sm:border-white/20 sm:bg-white/8 sm:p-1.5"
                >
                  <label htmlFor="custom-check-prompt" className="sr-only">
                    Instruksi pemeriksaan pesanan
                  </label>
                  <input
                    id="custom-check-prompt"
                    type="text"
                    value={goalPrompt}
                    onChange={(e) => onGoalPromptChange(e.target.value)}
                    disabled={isBusy}
                    placeholder="Tulis perintah khusus, atau langsung tekan Periksa..."
                    className="min-h-12 w-full sm:flex-1 rounded-full border border-white/20 bg-white/8 px-4 text-sm font-medium text-white placeholder:text-on-night-muted focus:outline-none sm:min-h-11 sm:border-0 sm:bg-transparent"
                  />
                  <button
                    type="submit"
                    disabled={isBusy}
                    className="t-press inline-flex min-h-12 w-full sm:w-auto shrink-0 items-center justify-center gap-2 rounded-full bg-white px-6 py-2.5 text-sm font-semibold text-ink hover:bg-canvas disabled:opacity-55 whitespace-nowrap"
                  >
                    {isBusy ? (
                      <>
                        <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                        <span>Memeriksa...</span>
                      </>
                    ) : (
                      <>
                        <span>Periksa Struk</span>
                        <ArrowRight className="size-4" strokeWidth={1.8} aria-hidden="true" />
                      </>
                    )}
                  </button>
                </form>
              </div>
            </div>

            <div className="hidden sm:grid grid-cols-3 gap-3 border-t border-white/14 pt-5">
              {steps.map((st, idx) => {
                const stepIndex = idx + 1
                const reached = activeStep >= stepIndex
                return (
                  <div key={st.num} className="flex items-center gap-3 text-left">
                    <span
                      className={`inline-flex size-7 shrink-0 items-center justify-center rounded-full border text-xs font-semibold tabular-nums ${reached
                        ? 'border-focus-dark bg-focus-dark/15 text-focus-dark'
                        : 'border-white/20 text-on-night-muted'
                        }`}
                    >
                      {st.num}
                    </span>
                    <span
                      className={`text-xs sm:text-sm font-medium ${reached ? 'text-white' : 'text-on-night-muted'
                        }`}
                    >
                      {st.label}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Empty Data State Before First Check */}
          <div className="rounded-[20px] sm:rounded-[22px] border border-dashed border-hairline bg-surface p-6 text-left space-y-2">
            <p className="text-base font-bold text-ink">
              Belum ada hasil pemeriksaan pesanan.
            </p>
            <p className="text-xs sm:text-sm font-medium text-ink-muted max-w-[54ch]">
              Setelah pemeriksaan pertama selesai, pesanan baru akan masuk secara real-time dan Anda bisa langsung memutuskannya tanpa perlu menekan Periksa lagi.
            </p>
          </div>
        </div>
      ) : (
        /* STATE 2: User Lama / Real-Time Aktif -> Langsung Putuskan Tanpa Periksa Manual */
        <div
          data-tour="check-console"
          className="t-panel-swap grid grid-cols-1 gap-4 lg:gap-6 lg:grid-cols-12 lg:items-start"
        >
          {/* SPOTLIGHT: Urgent / Sensitive Decisions */}
          <div
            className={`rounded-[20px] sm:rounded-[22px] border p-4 sm:p-6 space-y-4 sm:space-y-5 lg:col-span-7 ${priorityOrders.length > 0
              ? 'border-risk-border bg-surface'
              : 'border-hairline bg-surface'
              }`}
          >
            <header className="flex flex-col gap-3 border-b border-hairline pb-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  {priorityOrders.length > 0 ? (
                    <AlertTriangle
                      className="size-4 text-risk shrink-0"
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                  ) : (
                    <CheckCircle2
                      className="size-4 text-safe shrink-0"
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                  )}
                  <h2 className="text-base font-bold tracking-[-0.01em] text-ink">
                    {priorityOrders.length > 0
                      ? `Perlu Putusan Anda (${priorityOrders.length})`
                      : 'Tidak Ada Pesanan Bermasalah'}
                  </h2>
                </div>
                <p className="text-xs font-medium text-ink-muted leading-relaxed">
                  {priorityOrders.length > 0
                    ? 'Pesanan di bawah ditahan karena bukti transfer selisih atau menunggu izin Anda.'
                    : 'Semua bukti transfer masuk sudah cocok dengan catatan mutasi e-wallet.'}
                </p>
              </div>

          {pendingCount > 0 && (
            <Link
              to="/persetujuan"
              className="inline-flex min-h-11 w-full sm:w-auto shrink-0 items-center justify-center gap-2 rounded-full bg-ink px-5 py-2 text-xs font-semibold text-white transition-transform duration-200 hover:-translate-y-0.5 hover:bg-ink-hover no-underline whitespace-nowrap"
            >
              <span>Buka Semua ({pendingCount})</span>
              <ArrowRight className="size-3.5" strokeWidth={2} aria-hidden="true" />
            </Link>
          )}
        </header>

            {priorityOrders.length === 0 ? (
        <div className="rounded-[16px] border border-safe-border bg-safe-bg px-5 py-5 text-left space-y-1">
          <p className="text-sm font-bold text-safe">Semua Aman Terverifikasi</p>
          <p className="text-xs text-ink-muted">
            Tidak ada struk mencurigakan yang menunggu tindakan Anda.
          </p>
        </div>
      ) : (
        <ul className="space-y-3">
          {priorityOrders.map((chat) => {
            const cleanName = chat.sender_display_name
              .replace(/\[.*?\]/g, '')
              .trim()
            const amount = chat.extracted_receipt_cache?.claimed_amount_idr
            const isHold = chat.processing_status === 'HOLD_VERIFICATION'
            const anomalyNote =
              chat.extracted_receipt_cache?.visual_anomaly_notes

            return (
              <li
                key={chat.id}
                data-priority-item=""
                className={`rounded-[16px] border p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between ${isHold
                  ? 'border-risk-border bg-risk-bg/70'
                  : 'border-wait-border bg-wait-bg/70'
                  }`}
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-ink">
                      {cleanName}
                    </span>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${isHold
                        ? 'border-risk-border bg-surface text-risk'
                        : 'border-wait-border bg-surface text-wait'
                        }`}
                    >
                      {isHold ? 'Struk Bermasalah' : 'Butuh Konfirmasi'}
                    </span>
                    <span className="text-xs font-medium text-ink-muted tabular-nums">
                      {formatShortTime(chat.received_at)}
                    </span>
                  </div>

                  <p
                    className={`text-base font-bold tabular-nums ${isHold ? 'text-risk' : 'text-wait'
                      }`}
                  >
                    {amount ? formatIdr(amount) : 'Nominal belum terbaca'}
                  </p>

                  {anomalyNote && (
                    <p className="text-xs font-medium text-risk leading-relaxed">
                      Catatan cek: {anomalyNote}
                    </p>
                  )}
                </div>

                <Link
                  to="/persetujuan"
                  className={`t-press inline-flex min-h-12 w-full sm:w-auto shrink-0 items-center justify-center gap-2 rounded-full px-5 py-2 text-xs font-semibold no-underline whitespace-nowrap ${isHold
                    ? 'border border-risk-border bg-surface text-risk hover:bg-risk hover:text-white'
                    : 'bg-ink text-white hover:bg-ink-hover'
                    }`}
                >
                  <span>Tinjau &amp; Putuskan</span>
                  <ArrowRight className="size-3.5" strokeWidth={2} aria-hidden="true" />
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </div>

          {/* QUIET LIST: Verified Orders Already Safe in Kitchen */ }
  <div className="rounded-[20px] sm:rounded-[22px] border border-hairline bg-surface p-4 sm:p-6 space-y-4 lg:col-span-5">
    <header className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-4">
      <div className="space-y-0.5">
        <h2 className="text-base font-bold tracking-[-0.01em] text-ink">
          Sudah Cocok &amp; Siap Masak ({verifiedOrders.length})
        </h2>
        {unreadOrdersCount > 0 && (
          <p className="text-xs font-medium text-accent">
            +{unreadOrdersCount} pesan baru belum diperiksa
          </p>
        )}
      </div>
      <Link
        to="/pesanan"
        className="inline-flex min-h-10 items-center text-xs font-semibold text-accent hover:text-accent-hover underline whitespace-nowrap"
      >
        Semua ({chats.length})
      </Link>
    </header>

            {verifiedOrders.length === 0 ? (
              <p className="py-5 text-left text-xs font-medium text-ink-muted">
                Belum ada pesanan lunas hari ini.
              </p>
            ) : (
              <ul className="divide-y divide-hairline">
                {verifiedOrders.slice(0, 5).map((chat) => {
                  const cleanName = chat.sender_display_name
                    .replace(/\[.*?\]/g, '')
                    .trim()
                  const amount = chat.extracted_receipt_cache?.claimed_amount_idr
                  return (
                    <li
                      key={chat.id}
                      data-priority-item=""
                      className="flex items-center justify-between gap-3 py-3"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-ink">
                          {cleanName}
                        </p>
                        <p className="text-xs text-ink-muted tabular-nums">
                          {formatShortTime(chat.received_at)} · Cocok mutasi e-wallet
                        </p>
                      </div>
                      <span className="shrink-0 text-sm font-bold text-accent tabular-nums">
                        {amount ? formatIdr(amount) : 'Lunas'}
                      </span>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        </div>
      )}
    </section>
  )
}
