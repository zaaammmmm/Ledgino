import type { UmkmProfile, UpdateProfileRequest } from '@/types/api'
import { apiFetch } from './http'

export type UmkmCategory =
  | 'F&B / Kuliner'
  | 'Fashion & Busana'
  | 'Kriya & Kerajinan'
  | 'Sembako & Retail'
  | 'Jasa & Layanan'

export type EwalletProvider =
  | 'GoPay'
  | 'ShopeePay'
  | 'DANA'
  | 'OVO'
  | 'LinkAja'

export interface UmkmSetupProfile {
  businessName: string
  category: UmkmCategory
  whatsappNumber: string
  ewalletProvider: EwalletProvider
  ewalletNumber: string
  avatarUrl?: string
}

export const UMKM_CATEGORIES: UmkmCategory[] = [
  'F&B / Kuliner',
  'Fashion & Busana',
  'Kriya & Kerajinan',
  'Sembako & Retail',
  'Jasa & Layanan',
]

export const EWALLET_PROVIDERS: EwalletProvider[] = [
  'GoPay',
  'ShopeePay',
  'DANA',
  'OVO',
  'LinkAja',
]

export const PROFILE_STORAGE_KEY = 'ledgino_umkm_profile_v1'
export const ONBOARDING_PENDING_KEY = 'ledgino_onboarding_pending_v1'
export const UMKM_PROFILE_UPDATED_EVENT = 'ledgino:umkm-profile-updated'

export function markOnboardingPending(): void {
  try {
    sessionStorage.setItem(ONBOARDING_PENDING_KEY, '1')
  } catch {
    // Ignore storage quota errors
  }
}

export function clearOnboardingPending(): void {
  try {
    sessionStorage.removeItem(ONBOARDING_PENDING_KEY)
  } catch {
    // Ignore storage quota errors
  }
}

export function isOnboardingPending(): boolean {
  try {
    return sessionStorage.getItem(ONBOARDING_PENDING_KEY) === '1'
  } catch {
    return false
  }
}

export const DEFAULT_UMKM_PROFILE: UmkmSetupProfile = {
  businessName: 'Dapur Kebuli Ibu Sari',
  category: 'F&B / Kuliner',
  whatsappNumber: '081234567890',
  ewalletProvider: 'GoPay',
  ewalletNumber: '081234567890',
}

export function clearUmkmProfile(): void {
  try {
    localStorage.removeItem(PROFILE_STORAGE_KEY)
  } catch {
    // Ignore storage quota errors
  }
}

export function hasSavedUmkmProfile(): boolean {
  try {
    return localStorage.getItem(PROFILE_STORAGE_KEY) !== null
  } catch {
    return true
  }
}

export function loadUmkmProfile(): UmkmSetupProfile | null {
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<UmkmSetupProfile>
    return {
      businessName: parsed.businessName?.trim() || DEFAULT_UMKM_PROFILE.businessName,
      category: UMKM_CATEGORIES.includes(parsed.category as UmkmCategory)
        ? (parsed.category as UmkmCategory)
        : DEFAULT_UMKM_PROFILE.category,
      whatsappNumber: parsed.whatsappNumber ?? DEFAULT_UMKM_PROFILE.whatsappNumber,
      ewalletProvider: EWALLET_PROVIDERS.includes(
        parsed.ewalletProvider as EwalletProvider,
      )
        ? (parsed.ewalletProvider as EwalletProvider)
        : DEFAULT_UMKM_PROFILE.ewalletProvider,
      ewalletNumber: parsed.ewalletNumber ?? DEFAULT_UMKM_PROFILE.ewalletNumber,
      avatarUrl: parsed.avatarUrl?.trim() || undefined,
    }
  } catch {
    return null
  }
}

export function saveUmkmProfile(profile: UmkmSetupProfile): void {
  try {
    localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile))
  } catch {
    // Ignore storage quota errors
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent<UmkmSetupProfile>(UMKM_PROFILE_UPDATED_EVENT, {
        detail: profile,
      }),
    )
  }
}

export function getBusinessInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'UM'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
}

export function toApiProfile(profile: UmkmSetupProfile): UpdateProfileRequest {
  return {
    business_name:
      profile.businessName.trim() || DEFAULT_UMKM_PROFILE.businessName,
    category: profile.category,
    whatsapp_number:
      profile.whatsappNumber.trim() || DEFAULT_UMKM_PROFILE.whatsappNumber,
    ewallet_provider: profile.ewalletProvider,
    ewallet_number:
      profile.ewalletNumber.trim() || DEFAULT_UMKM_PROFILE.ewalletNumber,
  }
}

export function fromApiProfile(dto: UmkmProfile): UmkmSetupProfile {
  return {
    businessName: dto.business_name?.trim() ?? '',
    category: UMKM_CATEGORIES.includes(dto.category as UmkmCategory)
      ? (dto.category as UmkmCategory)
      : DEFAULT_UMKM_PROFILE.category,
    whatsappNumber: dto.whatsapp_number?.trim() ?? '',
    ewalletProvider: EWALLET_PROVIDERS.includes(
      dto.ewallet_provider as EwalletProvider,
    )
      ? (dto.ewallet_provider as EwalletProvider)
      : DEFAULT_UMKM_PROFILE.ewalletProvider,
    ewalletNumber: dto.ewallet_number?.trim() ?? '',
  }
}

export async function fetchUmkmProfileFromApi(): Promise<UmkmSetupProfile | null> {
  try {
    const dto = await apiFetch<UmkmProfile>('/api/profile')
    const mapped = fromApiProfile(dto)
    saveUmkmProfile(mapped)
    return mapped
  } catch {
    return null
  }
}

export async function syncUmkmProfileToApi(
  profile: UmkmSetupProfile,
): Promise<UmkmSetupProfile> {
  const dto = await apiFetch<UmkmProfile>('/api/profile', {
    method: 'PUT',
    body: JSON.stringify(toApiProfile(profile)),
  })
  const mapped = fromApiProfile(dto)
  saveUmkmProfile(mapped)
  return mapped
}
