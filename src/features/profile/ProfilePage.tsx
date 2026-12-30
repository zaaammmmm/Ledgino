import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { LogOut, Store } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useWorkspace } from '@/hooks/useWorkspace'
import { clearToken } from '@/lib/auth'
import {
  DEFAULT_UMKM_PROFILE,
  loadUmkmProfile,
  OPEN_UMKM_SETUP_EVENT,
  saveUmkmProfile,
  UMKM_PROFILE_UPDATED_EVENT,
  type UmkmSetupProfile,
} from '@/lib/umkmProfile'
import { ProfileDetailsCard } from './ProfileDetailsCard'
import { ProfileIdentityCard } from './ProfileIdentityCard'

export function ProfilePage() {
  const navigate = useNavigate()
  const { workspace } = useWorkspace()

  const [savedProfile, setSavedProfile] = useState<UmkmSetupProfile>(
    () => loadUmkmProfile() ?? DEFAULT_UMKM_PROFILE,
  )
  const [draft, setDraft] = useState<UmkmSetupProfile>(savedProfile)
  const [isEditing, setIsEditing] = useState(false)
  const [savedNotice, setSavedNotice] = useState<string | null>(null)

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
    setIsEditing(true)
  }

  function cancelEditing() {
    setDraft(savedProfile)
    setIsEditing(false)
  }

  function handleChangeDraft(patch: Partial<UmkmSetupProfile>) {
    setDraft((prev) => ({ ...prev, ...patch }))
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const nextProfile: UmkmSetupProfile = {
      businessName:
        draft.businessName.trim() || DEFAULT_UMKM_PROFILE.businessName,
      category: draft.category,
      whatsappNumber: draft.whatsappNumber.trim(),
      ewalletProvider: draft.ewalletProvider,
      ewalletNumber: draft.ewalletNumber.trim(),
    }
    saveUmkmProfile(nextProfile)
    setSavedProfile(nextProfile)
    setDraft(nextProfile)
    setIsEditing(false)
    setSavedNotice('Profil usaha dan mutasi e-wallet berhasil diperbarui.')
  }

  function handleLogout() {
    clearToken()
    navigate('/login', { replace: true })
  }

  const activeProfile = isEditing ? draft : savedProfile
  const activeDisplayName =
    activeProfile.businessName.trim() || DEFAULT_UMKM_PROFILE.businessName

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
            onClick={() =>
              window.dispatchEvent(new Event(OPEN_UMKM_SETUP_EVENT))
            }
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
            onClick={handleLogout}
            className="t-press inline-flex min-h-12 flex-1 sm:flex-none items-center justify-center gap-2 rounded-full border border-hairline bg-surface px-5 text-xs sm:text-sm font-semibold text-ink hover:border-risk-border hover:bg-risk-bg hover:text-risk whitespace-nowrap"
          >
            <LogOut className="size-4 shrink-0" strokeWidth={1.9} aria-hidden="true" />
            <span>Keluar Sesi</span>
          </button>
        </div>
      </header>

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
          savedNotice={savedNotice}
          onStartEditing={startEditing}
          onCancelEditing={cancelEditing}
          onChangeDraft={handleChangeDraft}
          onSubmit={handleSubmit}
        />
      </div>
    </div>
  )
}
