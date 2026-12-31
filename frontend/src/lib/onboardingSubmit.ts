import { resetTourSeen } from '@/data/dashboard/onboardingTourSteps'
import { ApiError } from '@/lib/http'
import { appendCustomStocks, createStockApi } from '@/lib/stockTemplates'
import {
  clearOnboardingPending,
  isOnboardingPending,
  saveUmkmProfile,
  syncUmkmProfileToApi,
  type UmkmSetupProfile,
} from '@/lib/umkmProfile'
import type { KitchenStock } from '@/types/api'

export interface PersistOnboardingResult {
  error: string | null
  wasInitialOnboarding: boolean
}

export async function persistOnboardingData(
  profile: UmkmSetupProfile,
  addedStocks: KitchenStock[],
): Promise<PersistOnboardingResult> {
  try {
    await syncUmkmProfileToApi(profile)
  } catch (err) {
    if (err instanceof ApiError && err.status === 400) {
      return { error: err.message, wasInitialOnboarding: false }
    }
    saveUmkmProfile(profile)
  }

  if (addedStocks.length > 0) {
    const offlinePending: KitchenStock[] = []
    for (const item of addedStocks) {
      try {
        await createStockApi(item)
      } catch (err) {
        if (err instanceof ApiError && err.status === 409) continue
        offlinePending.push(item)
      }
    }
    if (offlinePending.length > 0) {
      appendCustomStocks(offlinePending)
    }
  }

  const wasInitialOnboarding = isOnboardingPending()
  clearOnboardingPending()
  if (wasInitialOnboarding) {
    resetTourSeen()
  }

  return { error: null, wasInitialOnboarding }
}
