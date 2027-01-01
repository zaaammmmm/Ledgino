import { useEffect, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  KeyRound,
  Loader2,
  RefreshCw,
  RotateCcw,
  SendHorizontal,
  SlidersHorizontal,
  Wrench,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import {
  Reasoning,
  ReasoningContent,
  ReasoningTrigger,
} from '@/components/ui/reasoning'
import type { StreamConnectionState } from '@/hooks/useAgentTraceStream'
import type {
  AgentRunSummary,
  AgentTraceEvent,
  ScenarioTag,
} from '@/types/api'

const SCENARIO_OPTIONS: Array<{ value: ScenarioTag; label: string }> = [
  { value: 'SCENARIO_A', label: 'Skenario A: Defisit Semu (Sabtu Pagi)' },
  { value: 'SCENARIO_B', label: 'Skenario B: Kuota Kurang (Reschedule)' },
  { value: 'SCENARIO_C', label: 'Skenario C: Klaim Ulang Struk' },
]

const USER_PROMPT_TEMPLATES: ReadonlyArray<{
  label: string
  hint: string
  prompt: string
}> = [
  {
    label: 'Cek semua pesanan masuk',
    hint: 'Cocokkan seluruh struk ke mutasi e-wallet',
    prompt:
      'Periksa semua pesanan masuk, cocokkan foto bukti transfer ke mutasi e-wallet, dan tahan struk yang nominalnya selisih.',
  },
  {
    label: 'Fokus slot Sabtu Pagi',
    hint: 'Saring pesanan khusus jadwal Sabtu Pagi',
    prompt:
      'Periksa pesanan untuk slot Sabtu Pagi, verifikasi mutasi pembayarannya dulu sebelum memotong kuota dapur.',
  },
  {
    label: 'Cari bukti transfer ganda',
    hint: 'Tahan struk dengan referensi dipakai ulang',
    prompt:
      'Periksa ulang semua bukti transfer masuk dan tahan pesanan yang memakai kode referensi atau foto struk yang sama.',
  },
  {
    label: 'Atur jadwal saat kuota penuh',
    hint: 'Tawarkan pindah kloter untuk pesanan valid',
    prompt:
      'Cek sisa kuota dapur hari ini. Jika pesanan valid melebihi stok kloter utama, siapkan tawaran pindah ke kloter berikutnya.',
  },
]

const STREAM_BADGE: Record<
  StreamConnectionState,
  { label: string; className: string }
> = {
  idle: {
    label: 'Siap',
    className: 'border-hairline bg-canvas text-ink-muted',
  },
  connecting: {
    label: 'Menyambung',
    className: 'border-info-border bg-info-bg text-info',
  },
  live: {
    label: 'Live SSE',
    className: 'border-safe-border bg-safe-bg text-safe',
  },
  reconnecting: {
    label: 'Menyambung Ulang',
    className: 'border-wait-border bg-wait-bg text-wait',
  },
  closed: {
    label: 'Selesai',
    className: 'border-safe-border bg-safe-bg text-safe',
  },
  error: {
    label: 'Terputus',
    className: 'border-risk-border bg-risk-bg text-risk',
  },
}

const JURY_EVENT_LABEL: Record<AgentTraceEvent['event_type'], string> = {
  RUN_STARTED: 'Mulai',
  THINKING: 'Penalaran',
  REPLAN: 'Re-Plan Adaptif',
  TOOL_CALL: 'Tool Call',
  TOOL_RESULT: 'Hasil Tool',
  PROPOSAL_QUEUED: 'Usulan HITL',
  RUN_FINISHED: 'Selesai',
  RUN_FAILED: 'Gagal',
}

function friendlyStepTitle(event: AgentTraceEvent): string {
  switch (event.tool_name) {
    case 'get_pending_chats':
      return 'Membaca daftar pesanan masuk'
    case 'inspect_receipt_image':
      return 'Membaca foto bukti transfer'
    case 'verify_bank_mutation':
      return 'Mencocokkan pembayaran ke mutasi e-wallet'
    case 'check_kitchen_inventory':
      return 'Mengecek sisa kuota dapur'
    case 'find_fallback_slot_or_menu':
      return 'Mencari kloter atau menu pengganti'
    case 'propose_confirm_and_allocate':
      return 'Menyiapkan usulan pesanan valid'
    case 'propose_reschedule_offer':
      return 'Menyiapkan tawaran pindah jadwal'
    case 'propose_fraud_hold_and_report':
      return 'Menandai pesanan untuk ditahan sementara'
    default:
      if (event.event_type === 'REPLAN') return 'Menyesuaikan rencana pemeriksaan'
      if (event.event_type === 'RUN_STARTED') return 'Memulai pemeriksaan pesanan'
      if (event.event_type === 'RUN_FINISHED') return 'Pemeriksaan selesai'
      if (event.event_type === 'RUN_FAILED') return 'Pemeriksaan terhenti'
      return 'Memeriksa data pesanan'
  }
}

function formatTraceClock(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return date.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
}

export interface FirstLoginCheckConsoleProps {
  run: AgentRunSummary | null
  events: AgentTraceEvent[]
  lastEventId: string | null
  replanTriggered: boolean
  connectionState: StreamConnectionState
  streamError: string | null
  pendingCount: number
  goalPrompt: string
  onGoalPromptChange: (value: string) => void
  isBusy: boolean
  onSubmitCheck: () => void
  onReconnectTrace: () => void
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

export function FirstLoginCheckConsole({
  run,
  events,
  lastEventId,
  replanTriggered,
  connectionState,
  streamError,
  pendingCount,
  goalPrompt,
  onGoalPromptChange,
  isBusy,
  onSubmitCheck,
  onReconnectTrace,
  onReloadWorkspace,
  isJury,
  selectedScenario,
  onScenarioChange,
  isResetting,
  onResetScenario,
  judgeCodeDraft,
  onJudgeCodeDraftChange,
  onSaveJudgeCode,
}: FirstLoginCheckConsoleProps) {
  const [techControlsOpen, setTechControlsOpen] = useState(false)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    const el = textareaRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 120)}px`
  }, [goalPrompt])

  const hasConversation = Boolean(run || events.length > 0)
  const badge = STREAM_BADGE[connectionState]
  const latestEvent = events.at(-1) ?? null
  const terminalEvent = [...events]
    .reverse()
    .find(
      (ev) => ev.event_type === 'RUN_FINISHED' || ev.event_type === 'RUN_FAILED',
    )
  const replanEvent = [...events]
    .reverse()
    .find((ev) => ev.event_type === 'REPLAN')

  const friendlyEvents = events.filter(
    (ev) =>
      ev.event_type !== 'RUN_STARTED' &&
      ev.event_type !== 'TOOL_RESULT' &&
      ev.event_type !== 'THINKING',
  )

  function handleApplyTemplate(prompt: string) {
    onGoalPromptChange(prompt)
    textareaRef.current?.focus()
  }

  function handleComposerKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      if (!isBusy) onSubmitCheck()
    }
  }

  function handleRefreshTrace() {
    onReconnectTrace()
    onReloadWorkspace()
  }

  return (
    <div
      data-tour="check-console"
      className="t-panel-swap overflow-hidden rounded-[20px] sm:rounded-[22px] border border-hairline bg-surface text-left"
    >
      {/* 1. Unified Container Header */}
      <header className="border-b border-hairline bg-canvas/55 px-4 py-4 sm:px-6 sm:py-5 space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1.5 min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2.5 sm:block">
              <h2 className="font-sans text-[17px] sm:text-xl font-bold leading-snug tracking-[-0.02em] text-ink">
                Periksa bukti transfer masuk
              </h2>
              <span
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold sm:hidden ${
                  isBusy
                    ? 'border-info-border bg-info-bg text-info'
                    : badge.className
                }`}
              >
                {isBusy && (
                  <Loader2
                    className="size-3 animate-spin"
                    aria-hidden="true"
                  />
                )}
                <span>
                  {isBusy
                    ? isJury
                      ? badge.label
                      : 'Memeriksa'
                    : hasConversation
                      ? 'Selesai'
                      : 'Siap'}
                </span>
              </span>
            </div>
            <p className="text-xs sm:text-sm font-medium text-ink-muted leading-relaxed max-w-[62ch]">
              {isJury
                ? 'Pilih perintah di bawah atau tulis sendiri, lalu pantau proses pemeriksaan dan kontrol uji juri di sini.'
                : 'Pilih salah satu pilihan di bawah atau tulis perintah, lalu tekan tombol Periksa Struk.'}
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:shrink-0">
            <span
              className={`hidden sm:inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold ${
                isBusy
                  ? 'border-info-border bg-info-bg text-info'
                  : badge.className
              }`}
            >
              {isBusy && (
                <Loader2
                  className="size-3 animate-spin"
                  aria-hidden="true"
                />
              )}
              <span>
                {isBusy
                  ? isJury
                    ? badge.label
                    : 'Sedang memeriksa'
                  : hasConversation
                    ? 'Selesai'
                    : 'Siap'}
              </span>
            </span>

            {isJury && (
              <button
                type="button"
                aria-expanded={techControlsOpen}
                aria-controls="jury-tech-controls"
                onClick={() => setTechControlsOpen((prev) => !prev)}
                className="t-press inline-flex min-h-11 w-full items-center justify-between gap-1.5 rounded-full border border-hairline bg-surface px-4 text-xs font-semibold text-ink hover:border-ink sm:w-auto sm:justify-center sm:px-3.5"
              >
                <span className="inline-flex items-center gap-1.5">
                  <SlidersHorizontal
                    className="size-3.5 text-accent"
                    aria-hidden="true"
                  />
                  <span>Kontrol Juri</span>
                </span>
                <ChevronDown
                  className={`size-3.5 text-ink-muted transition-transform duration-200 ${
                    techControlsOpen ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>
            )}
          </div>
        </div>

        {/* Jury-only compact telemetry strip */}
        {isJury && (
          <div className="flex flex-col gap-2.5 pt-1 text-[11px] font-mono text-ink-muted tabular-nums sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
            <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 rounded-[12px] border border-hairline/80 bg-surface/80 px-3 py-2 sm:flex sm:flex-wrap sm:items-center sm:gap-x-3 sm:gap-y-1 sm:rounded-none sm:border-0 sm:bg-transparent sm:p-0">
              <span className="truncate">Skenario: {selectedScenario}</span>
              <span>Langkah: {run?.steps_taken ?? 0}/6</span>
              <span>Tool: {run?.tool_calls_count ?? 0}</span>
              <span>
                Token: {(run?.total_tokens ?? 0).toLocaleString('id-ID')}
              </span>
              {lastEventId && (
                <span className="col-span-2 sm:col-span-1">
                  Last-Event-ID: #{lastEventId}
                </span>
              )}
            </div>

            {run && (
              <button
                type="button"
                onClick={handleRefreshTrace}
                className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-full border border-hairline bg-surface px-3.5 font-sans text-xs font-semibold text-ink hover:border-ink sm:w-auto"
              >
                <RefreshCw
                  className="size-3.5"
                  strokeWidth={2}
                  aria-hidden="true"
                />
                <span>Muat Ulang Jejak</span>
              </button>
            )}
          </div>
        )}

        {/* Jury-only collapsible scenario reset + X-Judge-Code panel inside same container */}
        {isJury && techControlsOpen && (
          <div
            id="jury-tech-controls"
            className="t-collapse-in grid grid-cols-1 gap-3 border-t border-hairline pt-3 md:grid-cols-2"
          >
            <div className="rounded-[14px] border border-hairline bg-surface p-3.5 space-y-2">
              <label
                htmlFor="scenario-select"
                className="block text-xs font-semibold text-ink"
              >
                Skenario Uji &amp; Reset Demo
              </label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <select
                  id="scenario-select"
                  value={selectedScenario}
                  onChange={(e) =>
                    onScenarioChange(e.target.value as ScenarioTag)
                  }
                  className="min-h-11 w-full rounded-[10px] border border-input-border bg-canvas px-3 py-2 text-xs sm:text-sm text-ink sm:min-w-44 sm:flex-1"
                >
                  {SCENARIO_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={isResetting || isBusy}
                  onClick={() => onResetScenario(selectedScenario)}
                  className="t-press inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-[10px] border border-input-border bg-surface px-3.5 text-xs font-semibold text-ink hover:border-ink disabled:opacity-55 sm:w-auto"
                >
                  <RotateCcw className="size-3.5 shrink-0" aria-hidden="true" />
                  <span>{isResetting ? 'Mereset...' : 'Reset Demo'}</span>
                </button>
              </div>
            </div>

            <div className="rounded-[14px] border border-hairline bg-surface p-3.5 space-y-2">
              <label
                htmlFor="judge-code-input"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink"
              >
                <KeyRound className="size-3.5 text-accent" aria-hidden="true" />
                <span>Kode Akses Juri (X-Judge-Code)</span>
              </label>
              <div className="flex gap-2">
                <input
                  id="judge-code-input"
                  type="password"
                  value={judgeCodeDraft}
                  onChange={(e) => onJudgeCodeDraftChange(e.target.value)}
                  placeholder="Masukkan JUDGE_ACCESS_CODE"
                  className="min-h-11 min-w-0 flex-1 rounded-[10px] border border-input-border bg-canvas px-3 py-2 text-xs sm:text-sm text-ink"
                />
                <button
                  type="button"
                  onClick={onSaveJudgeCode}
                  className="t-press min-h-11 shrink-0 rounded-[10px] border border-input-border bg-surface px-4 text-xs font-semibold text-ink hover:border-ink"
                >
                  Simpan
                </button>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* 2. Prompt-Kit Chat Thread & Live Agent Process */}
      <div className="p-4 sm:p-6 space-y-4 sm:space-y-5">
        {!hasConversation ? (
          <div className="space-y-2.5">
            <p className="text-xs font-bold uppercase tracking-[0.04em] text-ink-muted">
              Pilih cara periksa
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {USER_PROMPT_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.label}
                  type="button"
                  disabled={isBusy}
                  onClick={() => handleApplyTemplate(tpl.prompt)}
                  className="t-press flex min-h-12 w-full items-center justify-between gap-3 rounded-[14px] border border-hairline bg-canvas/70 px-3.5 py-3 text-left transition-colors hover:border-ink/40 hover:bg-canvas disabled:opacity-55"
                >
                  <span className="min-w-0 space-y-0.5">
                    <span className="block text-sm font-semibold leading-snug text-ink">
                      {tpl.label}
                    </span>
                    <span className="block text-xs font-medium leading-relaxed text-ink-muted">
                      {tpl.hint}
                    </span>
                  </span>
                  <ArrowRight
                    className="size-4 shrink-0 text-ink-muted"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {/* User Prompt Message Bubble */}
            {run?.goal_prompt && (
              <div className="flex justify-end">
                <div className="max-w-[92%] sm:max-w-[78%] rounded-[18px] rounded-br-[6px] bg-ink px-4 py-3 text-sm leading-relaxed text-white">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.06em] text-on-night-muted mb-1">
                    Perintah Anda
                  </p>
                  <p>{run.goal_prompt}</p>
                </div>
              </div>
            )}

            {/* Assistant Message Block (prompt-kit Reasoning + Steps + Tool + Final Summary) */}
            <div className="rounded-[16px] sm:rounded-[18px] border border-hairline bg-canvas/55 p-3.5 sm:p-5 space-y-3.5 sm:space-y-4">
              <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                <span className="text-xs font-bold text-ink">
                  Asisten Ledgino
                </span>
                <span
                  aria-live="polite"
                  className="text-xs font-medium text-accent truncate max-w-full"
                >
                  {isBusy && latestEvent
                    ? isJury
                      ? `Langkah ${latestEvent.step}/6 · ${latestEvent.summary}`
                      : friendlyStepTitle(latestEvent)
                    : ''}
                </span>
              </div>

              {/* Prompt-Kit Collapsible Reasoning & Agent Process Timeline */}
              <Reasoning isStreaming={isBusy}>
                <ReasoningTrigger className="w-full min-h-11 justify-between text-left sm:w-auto sm:justify-start">
                  {isBusy
                    ? isJury
                      ? `Proses agen berjalan (${events.length} jejak)`
                      : 'Asisten sedang memeriksa pesanan dan bukti transfer...'
                    : isJury
                      ? `Lihat proses agen (${events.length} jejak · ${run?.steps_taken ?? 0} langkah · ${run?.tool_calls_count ?? 0} tool)`
                      : `Lihat tahap pemeriksaan (${Math.max(1, friendlyEvents.length)} tahap)`}
                </ReasoningTrigger>

                <ReasoningContent className="border-l-2 border-hairline pl-4">
                  {isJury ? (
                    /* JURI VIEW: Prompt-Kit Steps + Tool Calls with collapsible JSON */
                    <ol className="space-y-2.5 max-h-[44dvh] overflow-y-auto overscroll-contain pr-1">
                      {events.length === 0 && isBusy && (
                        <li className="flex items-center gap-2 text-xs text-ink-muted py-1">
                          <Loader2 className="size-3.5 animate-spin text-accent" aria-hidden="true" />
                          <span>Menghubungkan ke aliran proses agen...</span>
                        </li>
                      )}
                      {events.map((ev) => {
                        const hasDetail =
                          ev.detail && Object.keys(ev.detail).length > 0
                        const isReplan = ev.event_type === 'REPLAN'
                        const isFailed = ev.event_type === 'RUN_FAILED'
                        const isQueued = ev.event_type === 'PROPOSAL_QUEUED'

                        return (
                          <li
                            key={ev.seq}
                            className={`rounded-[12px] border p-3 text-xs space-y-1.5 ${
                              isReplan
                                ? 'border-info-border bg-info-bg/75'
                                : isFailed
                                  ? 'border-risk-border bg-risk-bg'
                                  : isQueued
                                    ? 'border-safe-border/75 bg-safe-bg/60'
                                    : 'border-hairline bg-surface'
                            }`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-1.5">
                                {isReplan ? (
                                  <RefreshCw
                                    className="size-3.5 text-info shrink-0"
                                    aria-hidden="true"
                                  />
                                ) : isFailed ? (
                                  <AlertTriangle
                                    className="size-3.5 text-risk shrink-0"
                                    aria-hidden="true"
                                  />
                                ) : ev.tool_name ? (
                                  <Wrench
                                    className="size-3.5 text-accent shrink-0"
                                    aria-hidden="true"
                                  />
                                ) : (
                                  <CheckCircle2
                                    className="size-3.5 text-safe shrink-0"
                                    aria-hidden="true"
                                  />
                                )}
                                <span className="font-semibold text-ink">
                                  {JURY_EVENT_LABEL[ev.event_type]}
                                </span>
                                <span className="font-mono text-[11px] text-ink-muted tabular-nums">
                                  #{ev.seq} · L{ev.step}
                                </span>
                                {ev.tool_name && (
                                  <code className="rounded-[6px] border border-hairline bg-canvas px-1.5 py-0.5 font-mono text-[11px] text-ink">
                                    {ev.tool_name}
                                  </code>
                                )}
                              </div>
                              <time
                                dateTime={ev.timestamp}
                                className="font-mono text-[11px] text-ink-muted tabular-nums"
                              >
                                {formatTraceClock(ev.timestamp)}
                              </time>
                            </div>

                            <p className="text-xs leading-relaxed text-ink">
                              {ev.summary}
                            </p>

                            {hasDetail && (
                              <details className="pt-1">
                                <summary className="text-[11px] font-semibold text-accent underline underline-offset-4">
                                  Detail input &amp; hasil tool
                                </summary>
                                <pre className="mt-2 overflow-x-auto rounded-[10px] bg-ink p-3 font-mono text-[11px] text-white">
                                  {JSON.stringify(ev.detail, null, 2)}
                                </pre>
                              </details>
                            )}
                          </li>
                        )
                      })}
                    </ol>
                  ) : (
                    /* PENGGUNA BARU VIEW: Plain-Indonesian steps without technical jargon */
                    <ol className="space-y-2">
                      {friendlyEvents.length === 0 && isBusy && (
                        <li className="flex items-center gap-2 text-xs text-ink-muted py-1">
                          <Loader2 className="size-3.5 animate-spin text-accent" aria-hidden="true" />
                          <span>Sedang membaca pesan masuk dan foto bukti transfer...</span>
                        </li>
                      )}
                      {friendlyEvents.map((ev) => (
                        <li
                          key={ev.seq}
                          className="flex items-start gap-2.5 text-xs leading-relaxed text-ink"
                        >
                          {ev.event_type === 'RUN_FAILED' ? (
                            <AlertTriangle
                              className="mt-0.5 size-3.5 shrink-0 text-risk"
                              aria-hidden="true"
                            />
                          ) : ev.event_type === 'REPLAN' ? (
                            <RefreshCw
                              className="mt-0.5 size-3.5 shrink-0 text-info"
                              aria-hidden="true"
                            />
                          ) : (
                            <CheckCircle2
                              className="mt-0.5 size-3.5 shrink-0 text-safe"
                              aria-hidden="true"
                            />
                          )}
                          <div className="min-w-0">
                            <span className="font-semibold text-ink">
                              {friendlyStepTitle(ev)}
                            </span>
                            <p className="text-ink-muted">{ev.summary}</p>
                          </div>
                        </li>
                      ))}
                    </ol>
                  )}
                </ReasoningContent>
              </Reasoning>

              {/* Adaptive Replan highlight for Jury */}
              {isJury && replanTriggered && replanEvent && (
                <div className="rounded-[12px] border border-info-border bg-info-bg p-3 text-xs text-ink space-y-1">
                  <p className="inline-flex items-center gap-1.5 font-semibold text-info">
                    <RefreshCw className="size-3.5 shrink-0" aria-hidden="true" />
                    <span>Penyesuaian Rencana Adaptif</span>
                  </p>
                  <p className="leading-relaxed">{replanEvent.summary}</p>
                </div>
              )}

              {/* SSE Stream Error */}
              {streamError && (
                <div
                  role="alert"
                  className="rounded-[12px] border border-risk-border bg-risk-bg p-3 text-xs text-risk space-y-2"
                >
                  <p className="flex items-start gap-2 leading-relaxed">
                    <AlertTriangle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                    <span>{streamError}</span>
                  </p>
                  <button
                    type="button"
                    onClick={handleRefreshTrace}
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-risk px-4 text-xs font-semibold text-white hover:bg-risk-hover"
                  >
                    <RefreshCw className="size-3.5" aria-hidden="true" />
                    <span>Muat Ulang Jejak</span>
                  </button>
                </div>
              )}

              {/* Final Assistant Summary Message + Action */}
              {!isBusy && (
                <div className="flex flex-col gap-3 border-t border-hairline pt-3.5 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-sm font-medium leading-relaxed text-ink">
                    {terminalEvent?.summary ??
                      (pendingCount > 0
                        ? `Pemeriksaan selesai. Ada ${pendingCount} pesanan menunggu persetujuan Anda.`
                        : 'Pemeriksaan selesai. Semua pesanan terbaru sudah diproses.')}
                  </p>

                  {pendingCount > 0 && (
                    <Link
                      to="/persetujuan"
                      className="t-press inline-flex min-h-12 w-full shrink-0 items-center justify-center gap-1.5 rounded-full bg-ink px-4 text-sm font-semibold text-white hover:bg-ink-hover no-underline whitespace-nowrap sm:min-h-11 sm:w-auto sm:text-xs"
                    >
                      <span>Tinjau Putusan ({pendingCount})</span>
                      <ArrowRight className="size-4 sm:size-3.5" aria-hidden="true" />
                    </Link>
                  )}
                </div>
              )}
            </div>

            {/* Compact prompt suggestion strip for regular users after first run */}
            {!isJury && (
              <div className="space-y-2">
                <p className="text-xs font-semibold text-ink-muted">
                  Coba perintah lain
                </p>
                <div className="grid grid-cols-1 gap-2 sm:flex sm:flex-wrap">
                  {USER_PROMPT_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.label}
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleApplyTemplate(tpl.prompt)}
                      className="t-press inline-flex min-h-11 w-full items-center justify-between gap-2 rounded-[12px] border border-hairline bg-canvas px-3.5 text-left text-xs font-semibold text-ink hover:border-ink disabled:opacity-50 sm:w-auto sm:justify-center sm:rounded-full"
                    >
                      <span>{tpl.label}</span>
                      <ArrowRight
                        className="size-3.5 shrink-0 text-ink-muted sm:hidden"
                        aria-hidden="true"
                      />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* 3. WhatsApp-style Inline Chat Composer */}
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (!isBusy) onSubmitCheck()
          }}
          className="space-y-1.5"
        >
          <div className="flex items-end gap-2 rounded-[24px] border border-input-border bg-canvas py-1.5 pl-4 pr-1.5 transition-colors focus-within:border-ink focus-within:bg-surface focus-within:ring-2 focus-within:ring-ink/15">
            <label htmlFor="custom-check-prompt" className="sr-only">
              Perintah pemeriksaan pesanan untuk asisten
            </label>
            <textarea
              ref={textareaRef}
              id="custom-check-prompt"
              rows={1}
              spellCheck={false}
              value={goalPrompt}
              onChange={(e) => onGoalPromptChange(e.target.value)}
              onKeyDown={handleComposerKeyDown}
              disabled={isBusy}
              placeholder="Tulis perintah periksa bukti transfer..."
              className="max-h-[120px] min-h-[44px] w-full flex-1 resize-none bg-transparent py-2.5 text-sm font-normal leading-relaxed text-ink placeholder:text-ink-muted focus:outline-none disabled:opacity-60"
            />

            <button
              type="submit"
              disabled={isBusy}
              aria-label={isBusy ? 'Sedang memeriksa bukti transfer' : 'Kirim perintah periksa bukti transfer'}
              title={isBusy ? 'Sedang memeriksa...' : 'Periksa Struk'}
              className="t-press inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-ink text-white transition-colors hover:bg-ink-hover disabled:opacity-55 sm:h-11 sm:w-auto sm:gap-1.5 sm:px-4"
            >
              {isBusy ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  <span className="hidden text-xs font-semibold sm:inline">
                    Memeriksa...
                  </span>
                </>
              ) : (
                <>
                  <span className="hidden text-xs font-semibold sm:inline">
                    Periksa
                  </span>
                  <SendHorizontal
                    className="size-[18px] translate-x-px sm:size-4"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                </>
              )}
            </button>
          </div>

          <p
            className={`px-2 text-[11px] font-normal text-ink-muted ${
              isBusy ? 'block' : 'hidden sm:block'
            }`}
          >
            {isBusy
              ? 'Asisten sedang memeriksa bukti transfer, mohon tunggu sebentar...'
              : 'Tekan Enter untuk mengirim, Shift+Enter untuk baris baru.'}
          </p>
        </form>
      </div>
    </div>
  )
}
