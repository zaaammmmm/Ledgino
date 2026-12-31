import { useEffect, useMemo, useState } from 'react'
import { OrderFlowBoard } from '@/features/dashboard/bento/OrderFlowBoard'
import { QuotaRadialBoard } from '@/features/dashboard/bento/QuotaRadialBoard'
import { DashboardSkeleton } from '@/components/ui/SectionSkeletons'
import { useWorkspace } from '@/hooks/useWorkspace'
import { computeCashflowSummary } from '@/lib/dashboard/quotaChartGeometry'
import { DashboardHero } from './DashboardHero'
import { DashboardStatusBanners } from './DashboardStatusBanners'
import { JuryTechnicalDrawer } from './JuryTechnicalDrawer'

export function DashboardPage() {
  const {
    workspace,
    isLoading,
    isMockMode,
    isDemoAccount,
    autoRunEnabled,
    isUpdatingAutoRun,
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
    setAutoRunEnabled,
    refreshWorkspace,
    silentRefreshWorkspace,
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

  const { verifiedRupiah, heldRupiah } = useMemo(
    () => computeCashflowSummary(chats),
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
          <DashboardStatusBanners
            isMockMode={isMockMode}
            isDemoAccount={isDemoAccount}
            errorMessage={errorMessage}
            actionMessage={actionMessage}
            selectedScenario={selectedScenario}
            judgeCodeDraft={judgeCodeDraft}
            onJudgeCodeDraftChange={setJudgeCodeDraft}
            onSaveJudgeCode={handleSaveJudgeCode}
            onEnableMockMode={enableMockMode}
            onRefreshWorkspace={refreshWorkspace}
          />

          <DashboardHero
            remainingQuota={remainingQuota}
            totalQuota={totalQuota}
            fillRatio={fillRatio}
            verifiedRupiah={verifiedRupiah}
            heldRupiah={heldRupiah}
            pendingCount={pendingCount}
            highRiskCount={highRiskCount}
            isAgentBusy={isAgentBusy}
          />

          <QuotaRadialBoard
            stocks={stocks}
            selectedSlotId={selectedSlotId}
            onSelectSlot={setSelectedSlotId}
            chats={chats}
            pendingApprovals={pendingApprovals}
          />

          <OrderFlowBoard
            run={latestRun}
            chats={chats}
            pendingApprovals={pendingApprovals}
            goalPrompt={goalPrompt}
            onGoalPromptChange={setGoalPrompt}
            isStarting={isRunningAgent}
            autoRunEnabled={autoRunEnabled}
            isUpdatingAutoRun={isUpdatingAutoRun}
            onToggleAutoRun={(enabled) => void setAutoRunEnabled(enabled)}
            onRunPrompt={(prompt) => void runAgent(prompt)}
            onReloadWorkspace={silentRefreshWorkspace}
          />

          {isDemoAccount && (
            <JuryTechnicalDrawer
              open={juryDrawerOpen}
              onToggle={() => setJuryDrawerOpen((prev) => !prev)}
              selectedScenario={selectedScenario}
              onScenarioChange={setSelectedScenario}
              latestRun={latestRun}
              isResetting={isResetting}
              isAgentBusy={isAgentBusy}
              onResetScenario={(scenario) => void resetScenario(scenario)}
              judgeCodeDraft={judgeCodeDraft}
              onJudgeCodeDraftChange={setJudgeCodeDraft}
              onSaveJudgeCode={handleSaveJudgeCode}
              onReloadWorkspace={refreshWorkspace}
            />
          )}
        </>
      )}
    </div>
  )
}
