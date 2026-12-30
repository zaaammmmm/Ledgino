import type { ScenarioTag, WorkspaceStateResponse } from '@/types/api'
import { SCENARIO_A_MOCK } from './workspace/scenarioA'
import { SCENARIO_B_MOCK } from './workspace/scenarioB'
import { SCENARIO_C_MOCK } from './workspace/scenarioC'

export function getMockWorkspace(
  scenario: ScenarioTag = 'SCENARIO_A',
): WorkspaceStateResponse {
  const source =
    scenario === 'SCENARIO_B'
      ? SCENARIO_B_MOCK
      : scenario === 'SCENARIO_C'
        ? SCENARIO_C_MOCK
        : SCENARIO_A_MOCK
  return structuredClone(source)
}
