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
import { CountUpNumber } from '../components/ui/CountUpNumber'
import { DashboardSkeleton } from '../components/ui/SectionSkeletons'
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
  const verifiedRupiah = useMemo(
    () =>
      chats
        .filter(
          (c) =>
            c.processing_status === 'ALLOCATED' ||
            c.processing_status === 'RESCHEDULE_OFFERED',
        )
        .reduce(
          (sum, c) =>
            sum + (c.extracted_receipt_cache?.claimed_amount_idr ?? 0),
          0,
        ),
    [chats],
  )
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
    <div className="space-y-4 lg:space-y-6">
      {isLoading ? (
        <DashboardSkeleton />
      ) : (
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
              className={`rounded-[14px] border px-4 py-3.5 text-sm space-y-3 ${actionMessage.type === 'success'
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

          {/* 1A. Mobile & Tablet Cockpit (< 1024px: Highlighted Quota Spotlight + Circular Fill Gauge + Money Strip) */}
          <section
            data-tour="hero-quota"
            aria-label="Ringkasan Cepat Ponsel"
            className="rounded-[20px] border border-hairline bg-surface p-4 space-y-4 text-left lg:hidden"
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <h1 className="font-sans text-xl font-bold leading-tight tracking-[-0.025em] text-ink">
                  Halo, Ibu Sari.
                </h1>
                <p className="text-xs font-medium text-ink-muted">
                  Ringkasan dapur hari ini
                </p>
              </div>
              {pendingCount > 0 && (
                <span
                  className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-bold tabular-nums ${highRiskCount > 0
                    ? 'border-risk-border bg-risk-bg text-risk'
                    : 'border-wait-border bg-wait-bg text-wait'
                    }`}
                >
                  {pendingCount} perlu cek
                </span>
              )}
            </div>

            {/* Primary Highlighted Quota Spotlight + Circular Fill Ring */}
            {(() => {
              const filledBoxes = Math.max(0, totalQuota - remainingQuota)
              const fillPct =
                totalQuota > 0
                  ? Math.min(100, Math.round((filledBoxes / totalQuota) * 100))
                  : 0
              const isLowTotal = totalQuota > 0 && remainingQuota / totalQuota <= 0.2
              const ringR = 26
              const ringC = 2 * Math.PI * ringR
              const ringOffset = ringC - (fillPct / 100) * ringC

            return (
            <div className="flex items-center justify-between gap-4 rounded-[16px] border border-accent/25 bg-accent-soft/35 p-4 tabular-nums">
              <div className="min-w-0 space-y-1">
                <span className="inline-block text-[11px] font-bold uppercase tracking-[0.06em] text-accent">
                  Sisa Kuota Hari Ini
                </span>
                <div className="flex items-baseline gap-1.5">
                  <p className="font-sans text-4xl font-bold leading-none tracking-[-0.04em] text-ink">
                    <CountUpNumber value={remainingQuota} />
                  </p>
                  <span className="text-sm font-bold text-ink">box kosong</span>
                </div>
                <p className="text-xs font-medium text-ink-muted">
                  <strong className="text-ink">
                    <CountUpNumber value={filledBoxes} /> terisi
                  </strong>{' '}
                  dari {totalQuota} kapasitas loyang
                </p>
              </div>

              <div className="relative flex size-[68px] shrink-0 items-center justify-center">
                <svg
                  viewBox="0 0 64 64"
                  className="size-full -rotate-90"
                  aria-hidden="true"
                >
                  <circle
                    cx="32"
                    cy="32"
                    r={ringR}
                    fill="none"
                    stroke="rgba(3, 105, 161, 0.16)"
                    strokeWidth="6"
                  />
                  <circle
                    cx="32"
                    cy="32"
                    r={ringR}
                    fill="none"
                    stroke={isLowTotal ? '#0f172a' : '#0369a1'}
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeDasharray={ringC}
                    strokeDashoffset={ringOffset}
                  />
                </svg>
                <span className="absolute text-xs font-bold text-ink">
                  <CountUpNumber value={fillPct} format={(v) => `${v}%`} />
                </span>
              </div>
            </div>
            )
            })()}

            {/* Secondary 2-Col Money Strip (Green credit vs Soft-rose held) */}
            <div className="grid grid-cols-2 divide-x divide-hairline overflow-hidden rounded-[14px] border border-hairline bg-canvas tabular-nums">
              <div className="p-3">
                <span className="block text-[11px] font-semibold text-safe">
                  Uang Cocok E-Wallet
                </span>
                <p className="mt-0.5 truncate text-sm font-bold text-safe">
                  +<CountUpNumber value={verifiedRupiah} format={formatIdr} />
                </p>
              </div>
              <div className="p-3">
                <span
                  className={`block text-[11px] font-semibold ${heldRupiah > 0 ? 'text-risk' : 'text-ink-muted'}`}
                >
                  Struk Ditahan
                </span>
                <p
                  className={`mt-0.5 truncate text-sm font-bold ${heldRupiah > 0 ? 'text-risk' : 'text-ink'}`}
                >
                  <CountUpNumber value={heldRupiah} format={formatIdr} />
                </p>
              </div>
            </div>

            {/* Mobile Primary Action Row (48px tall, 8px gap) */}
            {pendingCount > 0 ? (
              <div className="grid grid-cols-2 gap-2">
                <Link
                  to="/persetujuan"
                  className="t-press inline-flex min-h-12 items-center justify-center gap-1.5 rounded-full bg-ink px-4 text-xs font-semibold text-white no-underline whitespace-nowrap"
                >
                  <span>Putuskan ({pendingCount})</span>
                  <ArrowRight className="size-3.5" strokeWidth={2} aria-hidden="true" />
                </Link>
                <Link
                  to="/stok"
                  className="t-press inline-flex min-h-12 items-center justify-center rounded-full border border-hairline bg-canvas px-4 text-xs font-semibold text-ink no-underline whitespace-nowrap"
                >
                  Cek Stok
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link
                  to="/pesanan"
                  className="t-press inline-flex min-h-12 items-center justify-center gap-1.5 rounded-full bg-ink px-4 text-xs font-semibold text-white no-underline whitespace-nowrap"
                >
                  <span>Pesanan</span>
                  <ArrowRight className="size-3.5" strokeWidth={2} aria-hidden="true" />
                </Link>
                <Link
                  to="/stok"
                  className="t-press inline-flex min-h-12 items-center justify-center rounded-full border border-hairline bg-canvas px-4 text-xs font-semibold text-ink no-underline whitespace-nowrap"
                >
                  Stok
                </Link>
              </div>
            )}
          </section>

          {/* 1B. Desktop Hero + 3D Matte-Clay Kitchen Diorama (lg+) */}
          <section
            data-tour="hero-quota"
            aria-label="Ringkasan Dapur Hari Ini"
            className="hidden lg:grid grid-cols-1 gap-8 items-center rounded-[26px] border border-hairline bg-surface p-8 lg:grid-cols-12 text-left"
          >
            <div className="space-y-5 lg:col-span-6">
              <div className="space-y-2">
                <h1 className="font-sans text-[clamp(2rem,3.4vw,3rem)] font-bold leading-[1.06] tracking-[-0.03em] text-ink">
                  Halo, Ibu Sari.
                </h1>
                <p className="text-sm font-medium text-ink-muted">
                  Tersisa{' '}
                  <strong className="text-ink tabular-nums">
                    <CountUpNumber value={remainingQuota} /> dari {totalQuota} box
                  </strong>{' '}
                  loyang hari ini ·{' '}
                  <strong className="text-safe tabular-nums">
                    +<CountUpNumber value={verifiedRupiah} format={formatIdr} />
                  </strong>{' '}
                  cocok e-wallet.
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
                          ? `Nominal ${formatIdr(heldRupiah)} tidak cocok mutasi e-wallet dan belum memotong kuota stok.`
                          : 'Tinjau bukti transfer e-wallet dan kuota stok sebelum diproses.'}
                      </p>
                    </div>
                  </div>

                  <Link
                    to="/persetujuan"
                    className="t-press inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-ink px-6 py-2.5 text-sm font-semibold text-white hover:bg-ink-hover no-underline whitespace-nowrap"
                  >
                    <span>Putuskan ({pendingCount})</span>
                    <ArrowRight className="size-4" strokeWidth={2} aria-hidden="true" />
                  </Link>
                </div>
              ) : (
                <div className="flex items-center gap-3 pt-1">
                  <Link
                    to="/pesanan"
                    className="t-press inline-flex min-h-12 items-center justify-center gap-2.5 rounded-full bg-ink px-6 py-2.5 text-sm font-semibold text-white hover:bg-ink-hover no-underline whitespace-nowrap"
                  >
                    <span>Lihat Pesanan Masuk</span>
                    <ArrowRight className="size-4" strokeWidth={2} aria-hidden="true" />
                  </Link>
                  <Link
                    to="/stok"
                    className="t-press inline-flex min-h-12 items-center justify-center rounded-full border border-hairline bg-canvas px-6 py-2.5 text-sm font-semibold text-ink hover:border-ink no-underline whitespace-nowrap"
                  >
                    Kelola Stok
                  </Link>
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

          {/* 2. Stepped Pie Quota & Cashflow Board */}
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
            className={`size-5 shrink-0 text-ink-muted transition-transform duration-200 ${juryDrawerOpen ? 'rotate-180' : ''
              }`}
            strokeWidth={1.75}
            aria-hidden="true"
          />
        </button>

        {juryDrawerOpen && (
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
        </>
      )}
    </div>
  )
}
