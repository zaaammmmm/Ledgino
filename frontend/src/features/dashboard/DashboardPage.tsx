import { useEffect, useMemo, useState } from 'react'
import { OrderFlowBoard } from '@/features/dashboard/bento/OrderFlowBoard'
import { QuotaRadialBoard } from '@/features/dashboard/bento/QuotaRadialBoard'
import { DashboardSkeleton } from '@/components/ui/SectionSkeletons'
import { useWorkspace } from '@/hooks/useWorkspace'
import { isJurySession } from '@/lib/auth'
import { computeCashflowSummary } from '@/lib/dashboard/quotaChartGeometry'
import {
  loadUmkmProfile,
  UMKM_PROFILE_UPDATED_EVENT,
  type UmkmSetupProfile,
} from '@/lib/umkmProfile'
import { DashboardHero } from './DashboardHero'
import { DashboardStatusBanners } from './DashboardStatusBanners'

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

  const [judgeCodeDraft, setJudgeCodeDraft] = useState(judgeCode)
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null)
  const [businessName, setBusinessName] = useState<string>(
    () => loadUmkmProfile()?.businessName?.trim() ?? '',
  )

  useEffect(() => {
    const onUpdated = (e: Event) => {
      const detail = (e as CustomEvent<UmkmSetupProfile>).detail
      setBusinessName(
        detail?.businessName?.trim() ??
          loadUmkmProfile()?.businessName?.trim() ??
          '',
      )
    }
    window.addEventListener(UMKM_PROFILE_UPDATED_EVENT, onUpdated)
    return () => {
      window.removeEventListener(UMKM_PROFILE_UPDATED_EVENT, onUpdated)
    }
  }, [])

  const greetingName = isDemoAccount
    ? businessName || 'Ibu Sari'
    : businessName || 'Pemilik Usaha'
  const isJury = isDemoAccount || isJurySession() || Boolean(judgeCode)

  useEffect(() => {
    document.title = 'Beranda | Ledgino'
    return () => {
      document.title = 'Ledgino'
    }
  }, [])

  // Refresh immediately when returning to Dashboard so newly received orders or auto-runs appear without polling delay.
  useEffect(() => {
    if (!isMockMode && !isLoading) {
      silentRefreshWorkspace()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
            greetingName={greetingName}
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
            isJury={isJury}
            selectedScenario={selectedScenario}
            onScenarioChange={setSelectedScenario}
            isResetting={isResetting}
            onResetScenario={(scenario) => void resetScenario(scenario)}
            judgeCodeDraft={judgeCodeDraft}
            onJudgeCodeDraftChange={setJudgeCodeDraft}
            onSaveJudgeCode={handleSaveJudgeCode}
          />
        </>
      )}
    </div>
  )
}
