import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import {
  clearJudgeCode,
  getJudgeCode,
  isAuthGuardBypassed,
  isDemoSession,
  setJudgeCode,
  setSessionAccountMode,
} from '../lib/auth'
import { ApiError, apiFetch } from '../lib/http'
import { getMockWorkspace } from '../data/workspaceMock'
import type {
  AutoRunResponse,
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
import {
  createStockApi,
  loadCustomStocks,
  saveCustomStocks,
} from '@/lib/stockTemplates'

const EMPTY_REAL_WORKSPACE: WorkspaceStateResponse = {
  is_demo: false,
  active_scenario: null,
  latest_run: null,
  chats: [],
  mutations: [],
  stocks: [],
  pending_approvals: [],
  kitchen_tickets: [],
  audit_logs: [],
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
  const [autoRunEnabled, setAutoRunEnabledState] = useState(false)
  const [isUpdatingAutoRun, setIsUpdatingAutoRun] = useState(false)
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

  const silentRefreshWorkspace = useCallback(() => {
    setErrorMessage(null)
    setReloadTick((prev) => prev + 1)
  }, [])

  const enableMockMode = useCallback((scenario: ScenarioTag = 'SCENARIO_A') => {
    if (!isDemoSession()) return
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
        if (typeof data.is_demo === 'boolean') {
          setSessionAccountMode(data.is_demo)
        }
        if (typeof data.auto_run_enabled === 'boolean') {
          setAutoRunEnabledState(data.auto_run_enabled)
        }
        setWorkspace(data)
        setIsMockMode(false)
        setErrorMessage(null)
        if (data.active_scenario) {
          setSelectedScenarioState(data.active_scenario)
        }
      })
      .catch(async (err: unknown) => {
        if (cancelled) return
        const isUnauthorized = err instanceof ApiError && err.status === 401
        if (!isUnauthorized && (import.meta.env.DEV || isAuthGuardBypassed())) {
          // Brief 280ms settle in fallback so section skeletons never flash abruptly
          await new Promise((resolve) => window.setTimeout(resolve, 280))
          if (cancelled) return
          if (isDemoSession()) {
            setIsMockMode(true)
            setWorkspace(getMockWorkspace(selectedScenarioRef.current))
            setErrorMessage(null)
            return
          }
          // Real/new user accounts never fall back to synthetic mock or seed data
          setIsMockMode(false)
          setWorkspace(structuredClone(EMPTY_REAL_WORKSPACE))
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

  // Fast silent polling (3s) when Real-Time mode is ON and tab is visible; also refresh immediately on tab focus.
  useEffect(() => {
    if (!autoRunEnabled || isMockMode || isLoading) return
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        silentRefreshWorkspace()
      }
    }, 3000)
    const onVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        silentRefreshWorkspace()
      }
    }
    document.addEventListener('visibilitychange', onVisibilityOrFocus)
    window.addEventListener('focus', onVisibilityOrFocus)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisibilityOrFocus)
      window.removeEventListener('focus', onVisibilityOrFocus)
    }
  }, [autoRunEnabled, isMockMode, isLoading, silentRefreshWorkspace])

  const setAutoRunEnabled = useCallback(
    async (enabled: boolean) => {
      if (isUpdatingAutoRun) return
      const previous = autoRunEnabled
      setAutoRunEnabledState(enabled)

      if (isMockMode) {
        setActionMessage({
          type: 'success',
          text: enabled
            ? 'Mode Real-Time aktif (simulasi lokal).'
            : 'Mode Manual aktif. Agen hanya berjalan saat Anda menekan tombol periksa.',
        })
        return
      }

      setIsUpdatingAutoRun(true)
      try {
        const res = await apiFetch<AutoRunResponse>('/api/workspace/auto-run', {
          method: 'PUT',
          body: JSON.stringify({ enabled }),
        })
        setAutoRunEnabledState(res.auto_run_enabled)
        setWorkspace((prev) =>
          prev ? { ...prev, auto_run_enabled: res.auto_run_enabled } : prev,
        )
        setActionMessage({
          type: 'success',
          text: res.auto_run_enabled
            ? 'Mode Real-Time aktif. Pesanan baru akan diproses otomatis saat masuk.'
            : 'Mode Manual aktif. Pesanan baru tidak memicu agen otomatis sampai Anda memeriksanya.',
        })
      } catch (err: unknown) {
        setAutoRunEnabledState(previous)
        setActionMessage({
          type: 'error',
          text:
            err instanceof Error
              ? `Gagal mengubah mode Real-Time: ${err.message}`
              : 'Gagal menyimpan pengaturan mode Real-Time.',
        })
      } finally {
        setIsUpdatingAutoRun(false)
      }
    },
    [autoRunEnabled, isMockMode, isUpdatingAutoRun],
  )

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
      const resolvedPrompt =
        promptToUse || DEFAULT_SCENARIO_PROMPTS[selectedScenario]

      try {
        const started = await apiFetch<StartAgentRunResponse>('/api/agent/run', {
          method: 'POST',
          body: JSON.stringify({
            goal_prompt: resolvedPrompt,
            scenario_tag: selectedScenario,
          }),
        })
        setWorkspace((prev) =>
          prev
            ? {
                ...prev,
                latest_run: {
                  id: started.run_id,
                  goal_prompt: resolvedPrompt,
                  scenario_tag: selectedScenario,
                  run_status: started.run_status,
                  steps_taken: 0,
                  tool_calls_count: 0,
                  prompt_tokens: 0,
                  completion_tokens: 0,
                  total_tokens: 0,
                  replan_triggered: false,
                  trace_events: [],
                  started_at: new Date().toISOString(),
                  finished_at: null,
                },
              }
            : prev,
        )
        setActionMessage({
          type: 'success',
          text: 'Pengecekan pesanan dan mutasi e-wallet dimulai. Pantau progres di bawah.',
        })
        silentRefreshWorkspace()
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
    [
      goalPrompt,
      isMockMode,
      isRunningAgent,
      selectedScenario,
      silentRefreshWorkspace,
    ],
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

  const addStock = useCallback(
    async (stock: KitchenStock): Promise<KitchenStock> => {
      if (isMockMode) {
        setCustomStocks((prev) => {
          const next = [stock, ...prev]
          saveCustomStocks(next)
          return next
        })
        return stock
      }

      const created = await createStockApi(stock)
      setWorkspace((prev) => {
        if (!prev) return prev
        const withoutDup = prev.stocks.filter((s) => s.id !== created.id)
        return { ...prev, stocks: [...withoutDup, created] }
      })
      return created
    },
    [isMockMode],
  )

  const workspace = useMemo<WorkspaceStateResponse | null>(() => {
    if (!rawWorkspace) return null
    if (!isMockMode || customStocks.length === 0) return rawWorkspace
    const existingIds = new Set(rawWorkspace.stocks.map((s) => s.id))
    const merged = [
      ...rawWorkspace.stocks,
      ...customStocks.filter((s) => !existingIds.has(s.id)),
    ]
    return { ...rawWorkspace, stocks: merged }
  }, [rawWorkspace, isMockMode, customStocks])

  const isDemoAccount = rawWorkspace?.is_demo ?? isDemoSession()

  const value = useMemo<WorkspaceContextValue>(
    () => ({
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
      clearActionMessage,
      enableMockMode,
      setAutoRunEnabled,
      refreshWorkspace,
      silentRefreshWorkspace,
      runAgent,
      resetScenario,
      addStock,
    }),
    [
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
      isRunningAgent,
      isResetting,
      judgeCode,
      saveJudgeCode,
      clearActionMessage,
      enableMockMode,
      setAutoRunEnabled,
      refreshWorkspace,
      silentRefreshWorkspace,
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
