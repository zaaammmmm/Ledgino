import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import {
  clearJudgeCode,
  getJudgeCode,
  isAuthGuardBypassed,
  setJudgeCode,
} from '../lib/auth'
import { ApiError, apiFetch } from '../lib/http'
import { getMockWorkspace } from '../data/workspaceMock'
import type {
  DemoResetResponse,
  KitchenStock,
  ScenarioTag,
  StartAgentRunResponse,
  WorkspaceStateResponse,
} from '../types/api'
import {
  DEFAULT_SCENARIO_PROMPTS,
  WorkspaceContext,
  type WorkspaceContextValue,
} from '@/hooks/useWorkspace'

const CUSTOM_STOCKS_KEY = 'ledgino_custom_stocks_v1'

function loadCustomStocks(): KitchenStock[] {
  try {
    const raw = localStorage.getItem(CUSTOM_STOCKS_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? (parsed as KitchenStock[]) : []
  } catch {
    return []
  }
}

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [rawWorkspace, setWorkspace] = useState<WorkspaceStateResponse | null>(
    null,
  )
  const [customStocks, setCustomStocks] = useState<KitchenStock[]>(() =>
    loadCustomStocks(),
  )
  const [isLoading, setIsLoading] = useState(true)
  const [isMockMode, setIsMockMode] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [actionMessage, setActionMessage] = useState<{
    type: 'success' | 'error' | 'rate_limit'
    text: string
  } | null>(null)
  const [reloadTick, setReloadTick] = useState(0)

  const [selectedScenario, setSelectedScenarioState] =
    useState<ScenarioTag>('SCENARIO_A')
  const selectedScenarioRef = useRef<ScenarioTag>('SCENARIO_A')
  const [goalPrompt, setGoalPrompt] = useState<string>(
    DEFAULT_SCENARIO_PROMPTS.SCENARIO_A,
  )
  const [isRunningAgent, setIsRunningAgent] = useState(false)
  const [isResetting, setIsResetting] = useState(false)
  const [judgeCode, setJudgeCodeState] = useState<string>(
    () => getJudgeCode() ?? '',
  )

  const refreshWorkspace = useCallback(() => {
    setIsLoading(true)
    setIsMockMode(false)
    setErrorMessage(null)
    setReloadTick((prev) => prev + 1)
  }, [])

  const enableMockMode = useCallback((scenario: ScenarioTag = 'SCENARIO_A') => {
    setIsMockMode(true)
    setIsLoading(false)
    setErrorMessage(null)
    setSelectedScenarioState(scenario)
    setGoalPrompt(DEFAULT_SCENARIO_PROMPTS[scenario])
    setWorkspace(getMockWorkspace(scenario))
    setActionMessage({
      type: 'success',
      text: `Data contoh lokal (${scenario}) aktif. Anda bisa mencoba seluruh tampilan halaman tanpa server.`,
    })
  }, [])

  const setSelectedScenario = useCallback((scenario: ScenarioTag) => {
    selectedScenarioRef.current = scenario
    setSelectedScenarioState(scenario)
    setGoalPrompt(DEFAULT_SCENARIO_PROMPTS[scenario])
  }, [])

  const saveJudgeCode = useCallback((code: string) => {
    const trimmed = code.trim()
    setJudgeCodeState(trimmed)
    if (trimmed) {
      setJudgeCode(trimmed)
    } else {
      clearJudgeCode()
    }
  }, [])

  const clearActionMessage = useCallback(() => {
    setActionMessage(null)
  }, [])

  useEffect(() => {
    let cancelled = false

    apiFetch<WorkspaceStateResponse>('/api/workspace/state')
      .then((data) => {
        if (cancelled) return
        setWorkspace(data)
        setIsMockMode(false)
        setErrorMessage(null)
        if (data.active_scenario) {
          setSelectedScenarioState(data.active_scenario)
        }
      })
      .catch(async (err: unknown) => {
        if (cancelled) return
        if (import.meta.env.DEV || isAuthGuardBypassed()) {
          // Brief 280ms settle in mock fallback so section skeletons never flash abruptly
          await new Promise((resolve) => window.setTimeout(resolve, 280))
          if (cancelled) return
          setIsMockMode(true)
          setWorkspace(getMockWorkspace(selectedScenarioRef.current))
          setErrorMessage(null)
          return
        }
        setErrorMessage(
          err instanceof Error
            ? `Gagal memuat data meja kerja (${err.message}).`
            : 'Gagal memuat data meja kerja dari server.',
        )
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [reloadTick])

  const runAgent = useCallback(
    async (customPrompt?: string) => {
      if (isRunningAgent) return
      setIsRunningAgent(true)
      setActionMessage(null)

      if (isMockMode) {
        window.setTimeout(() => {
          setWorkspace(getMockWorkspace(selectedScenario))
          setActionMessage({
            type: 'success',
            text: 'Simulasi pemeriksaan selesai. Lihat 2 item menunggu di halaman Perlu Dicek.',
          })
          setIsRunningAgent(false)
        }, 450)
        return
      }

      const promptToUse = (customPrompt ?? goalPrompt).trim()

      try {
        await apiFetch<StartAgentRunResponse>('/api/agent/run', {
          method: 'POST',
          body: JSON.stringify({
            goal_prompt:
              promptToUse || DEFAULT_SCENARIO_PROMPTS[selectedScenario],
            scenario_tag: selectedScenario,
          }),
        })
        setActionMessage({
          type: 'success',
          text: 'Pengecekan pesanan dan mutasi e-wallet dimulai. Pantau progres di bawah.',
        })
        refreshWorkspace()
      } catch (err: unknown) {
        if (err instanceof ApiError && err.status === 429) {
          setActionMessage({
            type: 'rate_limit',
            text: 'Batas 10 eksekusi agen per jam per IP tercapai. Masukkan Kode Akses Juri untuk melanjutkan pengujian tanpa batas IP.',
          })
        } else if (err instanceof ApiError && err.status === 409) {
          setActionMessage({
            type: 'error',
            text: 'Proses pengecekan lain sedang berjalan. Tunggu hingga selesai sebelum memulai siklus baru.',
          })
        } else {
          setActionMessage({
            type: 'error',
            text:
              err instanceof Error
                ? `Gagal menjalankan pengecekan: ${err.message}`
                : 'Gagal menjalankan agen pengecekan.',
          })
        }
      } finally {
        setIsRunningAgent(false)
      }
    },
    [goalPrompt, isMockMode, isRunningAgent, refreshWorkspace, selectedScenario],
  )

  const resetScenario = useCallback(
    async (scenario: ScenarioTag) => {
      if (isResetting) return
      setIsResetting(true)
      setActionMessage(null)

      if (isMockMode) {
        setSelectedScenarioState(scenario)
        setGoalPrompt(DEFAULT_SCENARIO_PROMPTS[scenario])
        setWorkspace(getMockWorkspace(scenario))
        setActionMessage({
          type: 'success',
          text: `Data contoh lokal diganti ke ${scenario}.`,
        })
        setIsResetting(false)
        return
      }

      try {
        const res = await apiFetch<DemoResetResponse>('/api/demo/reset', {
          method: 'POST',
          body: JSON.stringify({ scenario }),
        })
        setSelectedScenarioState(res.scenario)
        setGoalPrompt(DEFAULT_SCENARIO_PROMPTS[res.scenario])
        setActionMessage({
          type: 'success',
          text: `Data uji diatur ulang ke ${res.scenario} (${res.chats_seeded} pesanan, ${res.mutations_seeded} mutasi, ${res.stocks_seeded} slot stok).`,
        })
        refreshWorkspace()
      } catch (err: unknown) {
        setActionMessage({
          type: 'error',
          text:
            err instanceof Error
              ? `Gagal mengatur ulang skenario: ${err.message}`
              : 'Gagal mengatur ulang data uji.',
        })
      } finally {
        setIsResetting(false)
      }
    },
    [isMockMode, isResetting, refreshWorkspace],
  )

  const addStock = useCallback((stock: KitchenStock) => {
    setCustomStocks((prev) => {
      const next = [stock, ...prev]
      try {
        localStorage.setItem(CUSTOM_STOCKS_KEY, JSON.stringify(next))
      } catch {
        // Ignore storage quota errors
      }
      return next
    })
  }, [])

  const workspace = useMemo<WorkspaceStateResponse | null>(() => {
    if (!rawWorkspace) return null
    if (customStocks.length === 0) return rawWorkspace
    const existingIds = new Set(rawWorkspace.stocks.map((s) => s.id))
    const merged = [
      ...rawWorkspace.stocks,
      ...customStocks.filter((s) => !existingIds.has(s.id)),
    ]
    return { ...rawWorkspace, stocks: merged }
  }, [rawWorkspace, customStocks])

  const value = useMemo<WorkspaceContextValue>(
    () => ({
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
      clearActionMessage,
      enableMockMode,
      refreshWorkspace,
      runAgent,
      resetScenario,
      addStock,
    }),
    [
      workspace,
      isLoading,
      isMockMode,
      errorMessage,
      actionMessage,
      selectedScenario,
      setSelectedScenario,
      goalPrompt,
      isRunningAgent,
      isResetting,
      judgeCode,
      saveJudgeCode,
      clearActionMessage,
      enableMockMode,
      refreshWorkspace,
      runAgent,
      resetScenario,
      addStock,
    ],
  )

  return (
    <WorkspaceContext.Provider value={value}>
      {children}
    </WorkspaceContext.Provider>
  )
}
