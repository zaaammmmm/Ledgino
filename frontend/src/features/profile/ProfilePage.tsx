import { useEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { LogOut, Store } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useWorkspace } from '@/hooks/useWorkspace'
import { clearToken, isAuthenticated, isAuthGuardBypassed } from '@/lib/auth'
import { ApiError, apiFetch } from '@/lib/http'
import {
  DEFAULT_UMKM_PROFILE,
  EMPTY_UMKM_PROFILE,
  fetchUmkmProfileFromApi,
  loadUmkmProfile,
  saveUmkmProfile,
  syncUmkmProfileToApi,
  UMKM_PROFILE_UPDATED_EVENT,
  type UmkmSetupProfile,
} from '@/lib/umkmProfile'
import type { LogoutResponse } from '@/types/api'
import { ProfileDetailsCard } from './ProfileDetailsCard'
import { ProfileIdentityCard } from './ProfileIdentityCard'

export function ProfilePage() {
  const navigate = useNavigate()
  const { workspace, isDemoAccount, isLoading, errorMessage, refreshWorkspace } =
    useWorkspace()

  const fallbackProfile = isDemoAccount
    ? DEFAULT_UMKM_PROFILE
    : EMPTY_UMKM_PROFILE

  const [savedProfile, setSavedProfile] = useState<UmkmSetupProfile>(
    () => loadUmkmProfile() ?? fallbackProfile,
  )
  const [draft, setDraft] = useState<UmkmSetupProfile>(savedProfile)
  const [isEditing, setIsEditing] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const savingRef = useRef(false)
  const [savedNotice, setSavedNotice] = useState<string | null>(null)
  const [errorNotice, setErrorNotice] = useState<string | null>(null)

  useEffect(() => {
    document.title = 'Profil Usaha | Ledgino'
    return () => {
      document.title = 'Ledgino'
    }
  }, [])

  useEffect(() => {
    const onUpdated = (e: Event) => {
      const next = (e as CustomEvent<UmkmSetupProfile>).detail
      if (!next) return
      setSavedProfile(next)
      setDraft(next)
    }
    window.addEventListener(UMKM_PROFILE_UPDATED_EVENT, onUpdated)
    if (isAuthenticated() && !loadUmkmProfile()) {
      void fetchUmkmProfileFromApi()
    }
    return () => {
      window.removeEventListener(UMKM_PROFILE_UPDATED_EVENT, onUpdated)
    }
  }, [])

  const stocks = useMemo(() => workspace?.stocks ?? [], [workspace?.stocks])
  const categoryCount = useMemo(() => {
    const set = new Set(stocks.map((s) => s.category?.trim() || 'Produk Utama'))
    return set.size
  }, [stocks])
  const remainingStockCount = useMemo(
    () => stocks.reduce((sum, s) => sum + s.quota_remaining, 0),
    [stocks],
  )
  const mutationCount = workspace?.mutations.length ?? 0

  function startEditing() {
    setDraft(savedProfile)
    setSavedNotice(null)
    setErrorNotice(null)
    setIsEditing(true)
  }

  function cancelEditing() {
    setDraft(savedProfile)
    setErrorNotice(null)
    setIsEditing(false)
  }

  function handleChangeDraft(patch: Partial<UmkmSetupProfile>) {
    setDraft((prev) => ({ ...prev, ...patch }))
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (savingRef.current || isSaving) return
    setErrorNotice(null)
    const cleanBusinessName = draft.businessName.trim()
    if (!cleanBusinessName) {
      setErrorNotice('Nama usaha wajib diisi.')
      return
    }
    const nextProfile: UmkmSetupProfile = {
      businessName: cleanBusinessName,
      category: draft.category,
      whatsappNumber: draft.whatsappNumber.trim(),
      ewalletProvider: draft.ewalletProvider,
      ewalletNumber: draft.ewalletNumber.trim(),
    }

    savingRef.current = true
    setIsSaving(true)
    try {
      const synced = await syncUmkmProfileToApi(nextProfile)
      setSavedProfile(synced)
      setDraft(synced)
      setIsEditing(false)
      setSavedNotice('Profil usaha dan mutasi e-wallet berhasil disimpan ke server.')
    } catch (err) {
      if (err instanceof ApiError || !isAuthGuardBypassed()) {
        setErrorNotice(
          err instanceof Error
            ? `Gagal menyimpan profil usaha: ${err.message}`
            : 'Gagal menyimpan profil usaha ke server.',
        )
        return
      }
      saveUmkmProfile(nextProfile)
      setSavedProfile(nextProfile)
      setDraft(nextProfile)
      setIsEditing(false)
      setSavedNotice('Profil usaha disimpan lokal (mode pratinjau tanpa server).')
    } finally {
      savingRef.current = false
      setIsSaving(false)
    }
  }

  async function handleLogout() {
    if (isAuthenticated()) {
      await apiFetch<LogoutResponse>('/api/auth/logout', {
        method: 'POST',
      }).catch(() => undefined)
    }
    clearToken()
    navigate('/login', { replace: true })
  }

  const activeProfile = isEditing ? draft : savedProfile
  const activeDisplayName =
    activeProfile.businessName.trim() ||
    (isDemoAccount ? DEFAULT_UMKM_PROFILE.businessName : 'Usaha Anda')

  return (
    <div className="space-y-4 lg:space-y-6 text-left">
      <header className="flex flex-col gap-3 border-b border-hairline pb-4 lg:pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h1 className="font-sans text-[clamp(1.65rem,3.4vw,2.65rem)] font-bold leading-[1.08] tracking-[-0.03em] text-ink text-balance">
            Profil Usaha.
          </h1>
          <p className="text-xs sm:text-base font-medium text-ink-muted">
            Kelola identitas UMKM, kontak WhatsApp, dan nomor e-wallet usaha Anda.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => navigate('/onboarding')}
            className="t-press inline-flex min-h-12 flex-1 sm:flex-none items-center justify-center gap-2 rounded-full border border-hairline bg-surface px-5 text-xs sm:text-sm font-semibold text-ink hover:border-ink whitespace-nowrap"
          >
            <Store
              className="size-4 shrink-0 text-accent"
              strokeWidth={1.9}
              aria-hidden="true"
            />
            <span>Ulangi Pengisian Awal</span>
          </button>

          <button
            type="button"
            onClick={() => void handleLogout()}
            className="t-press inline-flex min-h-12 flex-1 sm:flex-none items-center justify-center gap-2 rounded-full border border-hairline bg-surface px-5 text-xs sm:text-sm font-semibold text-ink hover:border-risk-border hover:bg-risk-bg hover:text-risk whitespace-nowrap"
          >
            <LogOut className="size-4 shrink-0" strokeWidth={1.9} aria-hidden="true" />
            <span>Keluar Sesi</span>
          </button>
        </div>
      </header>

      {errorMessage && (
        <div
          role="alert"
          className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-[16px] border border-risk-border bg-risk-bg px-4 py-3 text-xs sm:text-sm font-semibold text-risk"
        >
          <span>{errorMessage}</span>
          <button
            type="button"
            onClick={refreshWorkspace}
            className="t-press min-h-11 w-full sm:w-auto rounded-full bg-ink px-4 py-2 text-xs font-semibold text-white hover:bg-ink-hover whitespace-nowrap"
          >
            Muat Ulang
          </button>
        </div>
      )}

      {errorNotice && (
        <div
          role="alert"
          className="rounded-[16px] border border-risk-border bg-risk-bg px-4 py-3 text-xs sm:text-sm font-semibold text-risk"
        >
          {errorNotice}
        </div>
      )}

      {isLoading ? (
        <div
          role="status"
          aria-label="Memuat data profil usaha"
          className="grid grid-cols-1 gap-4 lg:gap-6 lg:grid-cols-12"
        >
          <div className="h-64 animate-pulse rounded-[22px] border border-hairline bg-surface lg:col-span-5" />
          <div className="h-64 animate-pulse rounded-[22px] border border-hairline bg-surface lg:col-span-7" />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:gap-6 lg:grid-cols-12 lg:items-start">
          <ProfileIdentityCard
            displayName={activeDisplayName}
            category={activeProfile.category}
            ewalletProvider={activeProfile.ewalletProvider}
            ewalletNumber={activeProfile.ewalletNumber}
            whatsappNumber={activeProfile.whatsappNumber}
            categoryCount={categoryCount}
            remainingStockCount={remainingStockCount}
            mutationCount={mutationCount}
          />

          <ProfileDetailsCard
            savedProfile={savedProfile}
            draft={draft}
            isEditing={isEditing}
            isSaving={isSaving}
            savedNotice={savedNotice}
            onStartEditing={startEditing}
            onCancelEditing={cancelEditing}
            onChangeDraft={handleChangeDraft}
            onSubmit={handleSubmit}
          />
        </div>
      )}
    </div>
  )
}
