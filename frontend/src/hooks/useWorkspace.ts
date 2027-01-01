import { createContext, useContext } from 'react'
import type {
  KitchenStock,
  ScenarioTag,
  WorkspaceStateResponse,
} from '../types/api'

export const DEFAULT_SCENARIO_PROMPTS: Record<ScenarioTag, string> = {
  SCENARIO_A:
    'Rekonsiliasi seluruh pesanan kloter SABTU_PAGI: periksa bukti transfer terhadap mutasi e-wallet, cegah struk tidak cocok memotong kuota, lalu ajukan alokasi yang valid.',
  SCENARIO_B:
    'Verifikasi pesanan kloter MINGGU_PAGI: bila permintaan valid melebihi sisa stok, cari slot atau menu pengganti dan siapkan penawaran jadwal ulang.',
  SCENARIO_C:
    'Periksa seluruh bukti transfer masuk untuk mendeteksi potensi klaim ulang kode referensi yang sama, alokasikan klaim sah pertama, dan tahan klaim ganda.',
}

export type WorkspaceSlice =
  | 'chats'
  | 'mutations'
  | 'stocks'
  | 'run'
  | 'approvals'
  | 'tickets'
  | 'audits'

export interface WorkspaceContextValue {
  workspace: WorkspaceStateResponse | null
  isLoading: boolean
  isMockMode: boolean
  isDemoAccount: boolean
  autoRunEnabled: boolean
  isUpdatingAutoRun: boolean
  errorMessage: string | null
  actionMessage: {
    type: 'success' | 'error' | 'rate_limit'
    text: string
  } | null
  selectedScenario: ScenarioTag
  setSelectedScenario: (scenario: ScenarioTag) => void
  goalPrompt: string
  setGoalPrompt: (prompt: string) => void
  isRunningAgent: boolean
  isResetting: boolean
  judgeCode: string
  saveJudgeCode: (code: string) => void
  clearActionMessage: () => void
  enableMockMode: (scenario?: ScenarioTag) => void
  setAutoRunEnabled: (enabled: boolean) => Promise<void>
  ensureSlices: (slices: WorkspaceSlice[]) => Promise<void>
  refreshWorkspace: () => void
  silentRefreshWorkspace: () => void
  runAgent: (customPrompt?: string) => Promise<void>
  resetScenario: (scenario: ScenarioTag) => Promise<void>
  addStock: (stock: KitchenStock) => Promise<KitchenStock>
}

export const WorkspaceContext = createContext<WorkspaceContextValue | null>(
  null,
)

export function useWorkspace(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext)
  if (!ctx) {
    throw new Error('useWorkspace must be used inside WorkspaceProvider')
  }
  return ctx
}
