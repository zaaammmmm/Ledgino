import { useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  KeyRound,
  RotateCcw,
  ShieldAlert,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { AgentTracePanel } from '../components/AgentTracePanel/AgentTracePanel'
import { formatIdr } from '../components/DashboardBento/helpers'
import { KitchenClayDiorama3D } from '../components/DashboardBento/KitchenClayDiorama3D'
import { OrderFlowBoard } from '../components/DashboardBento/OrderFlowBoard'
import { QuotaRadialBoard } from '../components/DashboardBento/QuotaRadialBoard'
import { useWorkspace } from '../context/workspace-context'
import type { ScenarioTag } from '../types/api'

const SCENARIO_OPTIONS: Array<{ value: ScenarioTag; label: string }> = [
  { value: 'SCENARIO_A', label: 'Skenario A: Defisit Semu (Sabtu Pagi)' },
  { value: 'SCENARIO_B', label: 'Skenario B: Kuota Kurang (Reschedule)' },
  { value: 'SCENARIO_C', label: 'Skenario C: Klaim Ulang Struk' },
]

export function DashboardPage() {
  const {
    workspace,
    isLoading,
    isMockMode,
    errorMessage,
    actionMessage,
    selectedScenario,
    setSelectedScenario,
    goalPrompt,
    setGoalPrompt,
    isRunningAgent,
    isResetting,
    judgeCode,
    saveJudgeCode,
    enableMockMode,
    refreshWorkspace,
    runAgent,
    resetScenario,
  } = useWorkspace()

  const [juryDrawerOpen, setJuryDrawerOpen] = useState(false)
  const [judgeCodeDraft, setJudgeCodeDraft] = useState(judgeCode)
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null)

  useEffect(() => {
    document.title = 'Beranda | Ledgino'
    return () => {
      document.title = 'Ledgino'
    }
  }, [])

  const chats = useMemo(() => workspace?.chats ?? [], [workspace?.chats])
  const stocks = useMemo(() => workspace?.stocks ?? [], [workspace?.stocks])
  const pendingApprovals = workspace?.pending_approvals ?? []
  const latestRun = workspace?.latest_run ?? null

  const isAgentBusy = isRunningAgent || latestRun?.run_status === 'RUNNING'
  const pendingCount = pendingApprovals.filter(
    (p) => p.approval_status === 'PENDING',
  ).length
  const highRiskCount = pendingApprovals.filter(
    (p) => p.approval_status === 'PENDING' && p.risk_level === 'HIGH',
  ).length
  const heldRupiah = useMemo(
    () =>
      chats
        .filter((c) => c.processing_status === 'HOLD_VERIFICATION')
        .reduce(
          (sum, c) =>
            sum + (c.extracted_receipt_cache?.claimed_amount_idr ?? 0),
          0,
        ),
    [chats],
  )

  const remainingQuota = stocks.reduce((sum, s) => sum + s.quota_remaining, 0)
  const totalQuota = stocks.reduce((sum, s) => sum + s.quota_total, 0)
  const fillRatio =
    totalQuota > 0 ? Math.max(0, totalQuota - remainingQuota) / totalQuota : 0

  function handleSaveJudgeCode() {
    saveJudgeCode(judgeCodeDraft)
  }

  return (
    <div className="space-y-5">
      {isLoading && !workspace && (
        <div
          aria-live="polite"
          className="rounded-[14px] border border-hairline bg-surface px-5 py-3.5 text-sm text-ink-muted"
        >
          Sedang memuat ringkasan dapur hari ini...
        </div>
      )}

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
            onClick={refreshWorkspace}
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
            <button
              type="button"
              onClick={() => enableMockMode(selectedScenario)}
              className="min-h-11 rounded-[10px] border border-risk-border bg-surface px-4 py-2 text-xs font-semibold text-risk hover:bg-canvas"
            >
              Lihat Data Contoh
            </button>
            <button
              type="button"
              onClick={refreshWorkspace}
              className="min-h-11 rounded-[10px] bg-risk px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-risk-hover"
            >
              Muat Ulang
            </button>
          </div>
        </div>
      )}

      {actionMessage && (
        <div
          role={actionMessage.type === 'success' ? 'status' : 'alert'}
          aria-live="polite"
          className={`rounded-[14px] border px-4 py-3.5 text-sm space-y-3 ${
            actionMessage.type === 'success'
              ? 'border-safe-border bg-safe-bg text-safe'
              : actionMessage.type === 'rate_limit'
                ? 'border-wait-border bg-wait-bg text-wait'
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

          {actionMessage.type === 'rate_limit' && (
            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor="rate-limit-judge-code" className="sr-only">
                Kode Akses Juri
              </label>
              <input
                id="rate-limit-judge-code"
                type="password"
                value={judgeCodeDraft}
                onChange={(e) => setJudgeCodeDraft(e.target.value)}
                placeholder="Masukkan JUDGE_ACCESS_CODE"
                className="min-h-11 flex-1 min-w-52 rounded-[10px] border border-input-border bg-surface px-3.5 py-2 text-sm text-ink"
              />
              <button
                type="button"
                onClick={handleSaveJudgeCode}
                className="min-h-11 rounded-[10px] bg-accent px-4 py-2 text-sm font-semibold text-white hover:bg-accent-hover"
              >
                Simpan Kode Juri
              </button>
            </div>
          )}
        </div>
      )}

      {/* 1. Priority-First Hero + Real-Time 3D Matte-Clay Kitchen Diorama */}
      <section
        aria-label="Ringkasan Dapur Hari Ini"
        className="grid grid-cols-1 items-center gap-6 border-b border-hairline pb-7 lg:grid-cols-12 text-left"
      >
        <div className="space-y-5 lg:col-span-6">
          <div className="space-y-2">
            <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.08em] text-ink">
              <span className="h-[2px] w-4 bg-accent" aria-hidden="true" />
              <span className="text-accent">00</span>
              <span>Buku Kas PO Harian</span>
            </p>
            <h1 className="font-sans text-[clamp(2rem,3.6vw,2.85rem)] font-bold leading-[1.06] tracking-[-0.03em] text-ink text-balance">
              Halo, Ibu Sari.
            </h1>
            <p className="max-w-[46ch] text-sm sm:text-base font-medium leading-relaxed text-ink-muted">
              Sisa <strong className="text-ink tabular-nums">{remainingQuota} box</strong> kosong dari total{' '}
              <strong className="text-ink tabular-nums">{totalQuota} kuota loyang</strong> hari ini.
            </p>
          </div>

          {/* Highlighted Sensitive Alert Card */}
          {pendingCount > 0 ? (
            <div
              className={`rounded-[18px] border p-4 sm:p-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between ${
                highRiskCount > 0
                  ? 'border-risk-border bg-risk-bg'
                  : 'border-wait-border bg-wait-bg'
              }`}
            >
              <div className="flex items-start gap-3">
                <ShieldAlert
                  className={`mt-0.5 size-5 shrink-0 ${
                    highRiskCount > 0 ? 'text-risk' : 'text-wait'
                  }`}
                  strokeWidth={2}
                  aria-hidden="true"
                />
                <div className="space-y-0.5">
                  <p
                    className={`text-sm font-bold ${
                      highRiskCount > 0 ? 'text-risk' : 'text-wait'
                    }`}
                  >
                    {highRiskCount > 0
                      ? `Perlu Tindakan: ${highRiskCount} Struk Bermasalah Ditahan`
                      : `${pendingCount} Pesanan Menunggu Persetujuan Anda`}
                  </p>
                  <p className="text-xs font-medium text-ink-muted leading-relaxed">
                    {heldRupiah > 0
                      ? `Nominal ${formatIdr(heldRupiah)} tidak cocok mutasi bank dan belum memotong kuota loyang.`
                      : 'Tinjau bukti transfer dan kuota loyang sebelum dimasak.'}
                  </p>
                </div>
              </div>

              <Link
                to="/persetujuan"
                className="inline-flex min-h-12 w-full sm:w-auto shrink-0 items-center justify-center gap-2 rounded-full bg-ink px-6 py-2.5 text-sm font-semibold text-white transition-transform duration-200 hover:-translate-y-0.5 hover:bg-ink-hover no-underline whitespace-nowrap"
              >
                <span>Putuskan ({pendingCount})</span>
                <ArrowRight className="size-4" strokeWidth={2} aria-hidden="true" />
              </Link>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-1">
              <Link
                to="/pesanan"
                className="inline-flex min-h-12 w-full sm:w-auto items-center justify-center gap-2.5 rounded-full bg-ink px-6 py-2.5 text-sm font-semibold text-white transition-transform duration-200 hover:-translate-y-0.5 hover:bg-ink-hover no-underline whitespace-nowrap"
              >
                <span>Buka Daftar Pesanan</span>
                <ArrowRight className="size-4" strokeWidth={2} aria-hidden="true" />
              </Link>
              <span className="inline-flex items-center gap-2 text-xs font-semibold text-safe">
                <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
                Semua bukti transfer hari ini cocok mutasi bank
              </span>
            </div>
          )}
        </div>

        {/* Isometric 3D Matte-Clay UMKM Kitchen Diorama */}
        <div className="lg:col-span-6">
          <KitchenClayDiorama3D
            fillRatio={fillRatio}
            isBusy={isAgentBusy}
          />
        </div>
      </section>

      {/* 2. Concentric Radial Quota Dial + Interactive Cashflow Split Donut */}
      <QuotaRadialBoard
        stocks={stocks}
        selectedSlotId={selectedSlotId}
        onSelectSlot={setSelectedSlotId}
        chats={chats}
        pendingApprovals={pendingApprovals}
      />

      {/* 3. Clear 1-Click Assistant + Priority-First Order Decisions */}
      <OrderFlowBoard
        run={latestRun}
        chats={chats}
        pendingApprovals={pendingApprovals}
        goalPrompt={goalPrompt}
        onGoalPromptChange={setGoalPrompt}
        isStarting={isRunningAgent}
        onRunPrompt={(prompt) => void runAgent(prompt)}
        onReloadWorkspace={refreshWorkspace}
      />

      {/* 4. Hidden Technical Details strictly for Judges */}
      <section
        aria-labelledby="jury-drawer-heading"
        className="overflow-hidden rounded-[14px] border border-hairline bg-surface"
      >
        <button
          type="button"
          id="jury-drawer-heading"
          aria-expanded={juryDrawerOpen}
          aria-controls="jury-drawer-content"
          onClick={() => setJuryDrawerOpen((prev) => !prev)}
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
              juryDrawerOpen ? 'rotate-180' : ''
            }`}
            strokeWidth={1.75}
            aria-hidden="true"
          />
        </button>

        {juryDrawerOpen && (
          <div
            id="jury-drawer-content"
            className="border-t border-hairline bg-canvas p-5 space-y-5"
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
                      setSelectedScenario(e.target.value as ScenarioTag)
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
                    onClick={() => void resetScenario(selectedScenario)}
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
                    onChange={(e) => setJudgeCodeDraft(e.target.value)}
                    placeholder="Masukkan JUDGE_ACCESS_CODE"
                    className="min-h-11 min-w-0 flex-1 rounded-[10px] border border-input-border bg-surface px-3 py-2 text-sm text-ink"
                  />
                  <button
                    type="button"
                    onClick={handleSaveJudgeCode}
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
              onReloadWorkspace={refreshWorkspace}
            />
          </div>
        )}
      </section>
    </div>
  )
}
