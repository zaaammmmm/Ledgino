import { useMemo, useState } from 'react'
import {
  ArrowUp,
  Loader2,
  ShieldCheck,
  Square,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  PromptInput,
  PromptInputAction,
  PromptInputActions,
  PromptInputTextarea,
} from '@/components/ui/prompt-input'
import { PromptSuggestion } from '@/components/ui/prompt-suggestion'
import {
  Reasoning,
  ReasoningContent,
  ReasoningTrigger,
} from '@/components/ui/reasoning'
import type {
  AgentRunSummary,
  AgentTraceEvent,
  ScenarioTag,
} from '@/types/api'
import { useAgentTraceStream } from '../AgentTracePanel/use-agent-trace-stream'

interface AssistantCommandTileProps {
  run: AgentRunSummary | null
  goalPrompt: string
  onGoalPromptChange: (value: string) => void
  isStarting: boolean
  onRunPrompt: (prompt?: string) => void
  onSelectQuickAction: (scenario: ScenarioTag, prompt: string) => void
  onReloadWorkspace: () => void
}

const QUICK_COMMANDS: Array<{
  scenario: ScenarioTag
  label: string
  prompt: string
}> = [
  {
    scenario: 'SCENARIO_A',
    label: 'Cek pesanan Sabtu Pagi',
    prompt:
      'Cek semua pesanan Sabtu Pagi, cocokkan foto struk ke mutasi bank, dan tahan struk yang tidak cocok.',
  },
  {
    scenario: 'SCENARIO_B',
    label: 'Cari jadwal pengganti',
    prompt:
      'Cek pesanan Minggu Pagi dan carikan jadwal masak pengganti bila kuota sudah penuh.',
  },
  {
    scenario: 'SCENARIO_C',
    label: 'Cek struk ganda',
    prompt:
      'Periksa apakah ada dua pesanan yang memakai foto atau kode transfer yang sama.',
  },
]

function friendlyStepTitle(event: AgentTraceEvent): string {
  if (event.event_type === 'REPLAN') return 'Menyesuaikan Rencana Kuota'
  if (event.event_type === 'RUN_FAILED') return 'Pemeriksaan Terhenti'
  if (event.tool_name === 'inspect_receipt_image') return 'Membaca Foto Struk'
  if (event.tool_name === 'verify_bank_mutation') return 'Mencocokkan ke Bank'
  if (event.tool_name === 'check_kitchen_inventory') return 'Mengecek Kuota Dapur'
  if (event.tool_name === 'find_fallback_slot_or_menu') {
    return 'Mencari Jadwal Pengganti'
  }
  if (
    event.event_type === 'PROPOSAL_QUEUED' ||
    event.event_type === 'RUN_FINISHED'
  ) {
    return 'Keputusan Siap Diperiksa'
  }
  return 'Membaca Pesanan Masuk'
}

function buildReasoningMarkdown(events: AgentTraceEvent[]): string {
  return events
    .map((ev, index) => {
      const title = friendlyStepTitle(ev)
      if (ev.event_type === 'REPLAN') {
        return `> **${index + 1}. ${title}:** ${ev.summary}`
      }
      return `## ${index + 1}. ${title}\n- ${ev.summary}`
    })
    .join('\n')
}

export function AssistantCommandTile({
  run,
  goalPrompt,
  onGoalPromptChange,
  isStarting,
  onRunPrompt,
  onSelectQuickAction,
  onReloadWorkspace,
}: AssistantCommandTileProps) {
  const [inputValue, setInputValue] = useState('')

  const { events, connectionState } = useAgentTraceStream({
    runId: run?.id ?? null,
    runStatus: run?.run_status ?? null,
    initialEvents: run?.trace_events ?? [],
    initialReplanTriggered: run?.replan_triggered ?? false,
    onRunFinished: onReloadWorkspace,
  })

  const isBusy =
    isStarting ||
    run?.run_status === 'RUNNING' ||
    connectionState === 'live' ||
    connectionState === 'connecting'

  const reasoningMarkdown = useMemo(
    () => buildReasoningMarkdown(events),
    [events],
  )

  function handleSubmit() {
    if (isBusy) return
    const trimmed = inputValue.trim()
    const finalPrompt = trimmed || goalPrompt
    if (trimmed) {
      onGoalPromptChange(trimmed)
      setInputValue('')
    }
    onRunPrompt(finalPrompt)
  }

  return (
    <section
      aria-labelledby="assistant-heading"
      className="rounded-[22px] border border-hairline bg-surface p-5 sm:p-6 space-y-4"
    >
      <header className="flex flex-wrap items-center justify-between gap-2">
        <div className="space-y-0.5">
          <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.08em] text-ink">
            <span className="wayfarer-star size-3 bg-accent" aria-hidden="true" />
            <span className="text-accent">02</span>
            <span>Asisten Pemeriksa</span>
          </p>
          <h2
            id="assistant-heading"
            className="text-lg font-bold tracking-[-0.02em] text-ink"
          >
            Cek bukti transfer otomatis.
          </h2>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
            isBusy
              ? 'border-info-border bg-info-bg text-info'
              : 'border-safe-border bg-safe-bg text-safe'
          }`}
        >
          {isBusy ? (
            <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <ShieldCheck className="size-3.5" aria-hidden="true" />
          )}
          <span>{isBusy ? 'Memeriksa...' : 'Siap'}</span>
        </span>
      </header>

      {/* Single-row horizontal swipeable chips on mobile, wrap on desktop */}
      <div className="-mx-1 flex flex-nowrap gap-2 overflow-x-auto px-1 pb-1 sm:flex-wrap sm:overflow-visible">
        {QUICK_COMMANDS.map((cmd) => (
          <PromptSuggestion
            key={cmd.scenario}
            disabled={isBusy}
            onClick={() => {
              setInputValue(cmd.prompt)
              onSelectQuickAction(cmd.scenario, cmd.prompt)
            }}
            className="min-h-11 shrink-0 border-hairline bg-canvas px-4 text-sm font-medium text-ink hover:border-ink hover:bg-ink hover:text-white"
          >
            {cmd.label}
          </PromptSuggestion>
        ))}
      </div>

      {/* Standard prompt-kit PromptInput with labeled >=44px mobile pill CTA */}
      <PromptInput
        value={inputValue}
        onValueChange={setInputValue}
        isLoading={isBusy}
        onSubmit={handleSubmit}
        disabled={isBusy}
        className="w-full border-input-border bg-canvas"
      >
        <PromptInputTextarea
          aria-label="Ketik perintah untuk asisten"
          placeholder="Tulis perintah, misal: Cek semua struk Kebuli hari ini..."
          className="text-base text-ink placeholder:text-ink-muted/75"
        />
        <PromptInputActions className="justify-between pt-2">
          <span className="hidden px-2 text-xs text-ink-muted sm:inline">
            Tekan Enter untuk mulai cek
          </span>
          <PromptInputAction
            tooltip={isBusy ? 'Sedang memeriksa pesanan' : 'Mulai cek pesanan'}
          >
            <Button
              type="button"
              disabled={isBusy}
              onClick={handleSubmit}
              className="ml-auto min-h-11 min-w-11 rounded-full bg-ink px-4 text-sm font-semibold text-white transition-all duration-200 hover:-translate-y-px hover:bg-ink-hover"
            >
              {isBusy ? (
                <>
                  <Square className="size-3.5 fill-current" aria-hidden="true" />
                  <span>Memeriksa</span>
                </>
              ) : (
                <>
                  <span>Cek</span>
                  <ArrowUp className="size-4" aria-hidden="true" />
                </>
              )}
            </Button>
          </PromptInputAction>
        </PromptInputActions>
      </PromptInput>

      {/* Compact prompt-kit Reasoning Accordion */}
      {events.length > 0 && (
        <div aria-live="polite">
          <Reasoning isStreaming={isBusy}>
            <ReasoningTrigger>
              {isBusy
                ? 'Asisten sedang memeriksa bukti transfer...'
                : `Lihat langkah kerja asisten (${events.length} tahap)`}
            </ReasoningTrigger>
            <ReasoningContent
              markdown
              className="ml-2 border-l-2 border-l-hairline pl-3 pb-1"
            >
              {reasoningMarkdown}
            </ReasoningContent>
          </Reasoning>
        </div>
      )}
    </section>
  )
}
