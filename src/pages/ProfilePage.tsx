import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import {
  CheckCircle2,
  LogOut,
  Phone,
  Save,
  Store,
  Tag,
  Wallet,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { CountUpNumber } from '../components/ui/CountUpNumber'
import { useWorkspace } from '../context/workspace-context'
import { clearToken } from '../lib/auth'
import {
  DEFAULT_UMKM_PROFILE,
  EWALLET_PROVIDERS,
  getBusinessInitials,
  loadUmkmProfile,
  saveUmkmProfile,
  UMKM_CATEGORIES,
  type EwalletProvider,
  type UmkmCategory,
  type UmkmSetupProfile,
} from '../lib/umkmProfile'

export function ProfilePage() {
  const navigate = useNavigate()
  const { workspace } = useWorkspace()

  const initial = useMemo(
    () => loadUmkmProfile() ?? DEFAULT_UMKM_PROFILE,
    [],
  )

  const [businessName, setBusinessName] = useState(initial.businessName)
  const [category, setCategory] = useState<UmkmCategory>(initial.category)
  const [whatsappNumber, setWhatsappNumber] = useState(initial.whatsappNumber)
  const [ewalletProvider, setEwalletProvider] = useState<EwalletProvider>(
    initial.ewalletProvider,
  )
  const [ewalletNumber, setEwalletNumber] = useState(initial.ewalletNumber)
  const [savedNotice, setSavedNotice] = useState<string | null>(null)

  useEffect(() => {
    document.title = 'Profil Usaha | Ledgino'
    return () => {
      document.title = 'Ledgino'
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

  function fillDemoExample() {
    setBusinessName(DEFAULT_UMKM_PROFILE.businessName)
    setCategory(DEFAULT_UMKM_PROFILE.category)
    setWhatsappNumber(DEFAULT_UMKM_PROFILE.whatsappNumber)
    setEwalletProvider(DEFAULT_UMKM_PROFILE.ewalletProvider)
    setEwalletNumber(DEFAULT_UMKM_PROFILE.ewalletNumber)
    setSavedNotice(null)
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const nextProfile: UmkmSetupProfile = {
      businessName: businessName.trim() || DEFAULT_UMKM_PROFILE.businessName,
      category,
      whatsappNumber: whatsappNumber.trim(),
      ewalletProvider,
      ewalletNumber: ewalletNumber.trim(),
    }
    saveUmkmProfile(nextProfile)
    setSavedNotice('Profil usaha dan mutasi e-wallet berhasil diperbarui.')
  }

  function handleLogout() {
    clearToken()
    navigate('/login', { replace: true })
  }

  const displayName = businessName.trim() || DEFAULT_UMKM_PROFILE.businessName

  return (
    <div className="space-y-4 lg:space-y-6 text-left">
      {/* 1. Page Header */}
      <header className="flex flex-col gap-3 border-b border-hairline pb-4 lg:pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h1 className="font-sans text-[clamp(1.65rem,3.4vw,2.65rem)] font-bold leading-[1.08] tracking-[-0.03em] text-ink text-balance">
            Profil Usaha.
          </h1>
          <p className="text-xs sm:text-base font-medium text-ink-muted">
            Kelola identitas UMKM, kontak WhatsApp, dan nomor e-wallet usaha Anda.
          </p>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="t-press inline-flex min-h-12 w-full sm:w-auto items-center justify-center gap-2 rounded-full border border-hairline bg-surface px-5 text-xs sm:text-sm font-semibold text-ink hover:border-risk-border hover:bg-risk-bg hover:text-risk whitespace-nowrap"
        >
          <LogOut className="size-4 shrink-0" strokeWidth={1.9} aria-hidden="true" />
          <span>Keluar Sesi</span>
        </button>
      </header>

      {/* 2. Asymmetric Split: Left Identity Card (5) + Right Editable Form (7) */}
      <div className="grid grid-cols-1 gap-4 lg:gap-6 lg:grid-cols-12 lg:items-start">
        {/* Left: Deep-Navy UMKM Identity & Connected E-Wallet Card */}
        <aside
          data-surface="dark"
          aria-label="Kartu Identitas Usaha UMKM"
          className="rounded-[22px] bg-night p-5 sm:p-6 text-on-night space-y-5 lg:col-span-5"
        >
          {/* Business Identity Header */}
          <div className="flex items-center gap-4 border-b border-white/14 pb-5">
            <span
              aria-hidden="true"
              className="flex size-16 shrink-0 items-center justify-center rounded-[16px] bg-accent text-lg font-bold tracking-tight text-white"
            >
              {getBusinessInitials(displayName)}
            </span>
            <div className="min-w-0 space-y-1">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold text-focus-dark">
                <Tag className="size-3 shrink-0" aria-hidden="true" />
                {category}
              </span>
              <h2 className="truncate font-sans text-lg sm:text-xl font-bold leading-tight text-white">
                {displayName}
              </h2>
            </div>
          </div>

          {/* Live Contact & E-Wallet Connection Summary */}
          <div className="space-y-2.5 tabular-nums">
            <div className="flex items-center justify-between gap-3 rounded-[16px] border border-white/14 bg-white/6 px-4 py-3">
              <div className="flex items-center gap-3 min-w-0">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white/10 text-focus-dark">
                  <Wallet className="size-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold text-on-night-muted">
                    Mutasi E-Wallet ({ewalletProvider})
                  </p>
                  <p className="truncate text-sm font-bold text-white">
                    {ewalletNumber.trim() || 'Belum diisi'}
                  </p>
                </div>
              </div>
              <span className="shrink-0 rounded-full bg-emerald-400/15 px-2.5 py-1 text-[10px] font-bold text-emerald-300">
                Aktif
              </span>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-[16px] border border-white/14 bg-white/6 px-4 py-3">
              <div className="flex items-center gap-3 min-w-0">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white/10 text-focus-dark">
                  <Phone className="size-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold text-on-night-muted">
                    WhatsApp Pesanan
                  </p>
                  <p className="truncate text-sm font-bold text-white">
                    {whatsappNumber.trim() || 'Belum diisi'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Compact Operational Snapshot */}
          <div className="grid grid-cols-3 gap-2 border-t border-white/14 pt-4 text-center tabular-nums">
            <div className="rounded-[14px] border border-white/10 bg-white/5 px-2 py-3">
              <p className="text-lg font-bold text-white leading-none">
                <CountUpNumber value={categoryCount} />
              </p>
              <span className="mt-1 block text-[10px] font-medium text-on-night-muted">
                Kategori
              </span>
            </div>
            <div className="rounded-[14px] border border-white/10 bg-white/5 px-2 py-3">
              <p className="text-lg font-bold text-focus-dark leading-none">
                <CountUpNumber value={remainingStockCount} />
              </p>
              <span className="mt-1 block text-[10px] font-medium text-on-night-muted">
                Stok Sisa
              </span>
            </div>
            <div className="rounded-[14px] border border-white/10 bg-white/5 px-2 py-3">
              <p className="text-lg font-bold text-emerald-300 leading-none">
                <CountUpNumber value={mutationCount} />
              </p>
              <span className="mt-1 block text-[10px] font-medium text-on-night-muted">
                Mutasi
              </span>
            </div>
          </div>
        </aside>

        {/* Right: Editable UMKM Profile Form */}
        <section
          aria-labelledby="profile-form-heading"
          className="rounded-[22px] border border-hairline bg-surface p-5 sm:p-6 space-y-5 lg:col-span-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-4">
            <div>
              <h2
                id="profile-form-heading"
                className="text-base sm:text-lg font-bold text-ink"
              >
                Data Usaha UMKM
              </h2>
              <p className="text-xs font-medium text-ink-muted">
                Perubahan langsung menyesuaikan nama usaha, kategori stok, dan mutasi e-wallet.
              </p>
            </div>
            <button
              type="button"
              onClick={fillDemoExample}
              className="t-press inline-flex min-h-10 items-center gap-1.5 rounded-full border border-hairline bg-canvas px-3.5 text-xs font-semibold text-ink hover:border-ink/40"
            >
              <Store className="size-3.5 text-accent shrink-0" aria-hidden="true" />
              <span>Isi Contoh</span>
            </button>
          </div>

          {savedNotice && (
            <div
              role="status"
              className="flex items-center gap-2 rounded-[14px] border border-safe-border bg-safe-bg px-4 py-3 text-xs sm:text-sm font-semibold text-safe"
            >
              <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
              <span>{savedNotice}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label
                  htmlFor="profile-business-name"
                  className="block text-xs font-semibold text-ink"
                >
                  Nama Usaha (UMKM) *
                </label>
                <input
                  id="profile-business-name"
                  type="text"
                  required
                  value={businessName}
                  onChange={(e) => {
                    setBusinessName(e.target.value)
                    setSavedNotice(null)
                  }}
                  placeholder="Contoh: Dapur Kebuli Ibu Sari"
                  className="min-h-12 w-full rounded-[14px] border border-hairline bg-canvas px-4 text-sm text-ink placeholder:text-ink-muted focus:border-ink focus:bg-surface focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="profile-category"
                  className="block text-xs font-semibold text-ink"
                >
                  Kategori Usaha *
                </label>
                <select
                  id="profile-category"
                  value={category}
                  onChange={(e) => {
                    setCategory(e.target.value as UmkmCategory)
                    setSavedNotice(null)
                  }}
                  className="min-h-12 w-full rounded-[14px] border border-hairline bg-canvas px-4 text-sm font-medium text-ink focus:border-ink focus:bg-surface focus:outline-none"
                >
                  {UMKM_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="profile-whatsapp"
                className="block text-xs font-semibold text-ink"
              >
                No HP (WhatsApp) *
              </label>
              <input
                id="profile-whatsapp"
                type="tel"
                required
                value={whatsappNumber}
                onChange={(e) => {
                  setWhatsappNumber(e.target.value)
                  setSavedNotice(null)
                }}
                placeholder="Contoh: 081234567890"
                className="min-h-12 w-full rounded-[14px] border border-hairline bg-canvas px-4 text-sm tabular-nums text-ink placeholder:text-ink-muted focus:border-ink focus:bg-surface focus:outline-none"
              />
            </div>

            {/* E-Wallet Settings */}
            <div className="rounded-[16px] border border-hairline bg-canvas/70 p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-ink">
                <Wallet className="size-4 text-accent shrink-0" aria-hidden="true" />
                <span>Mutasi E-Wallet Usaha</span>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label
                    htmlFor="profile-ewallet-provider"
                    className="block text-xs font-semibold text-ink-muted"
                  >
                    Pilih E-Wallet *
                  </label>
                  <select
                    id="profile-ewallet-provider"
                    value={ewalletProvider}
                    onChange={(e) => {
                      setEwalletProvider(e.target.value as EwalletProvider)
                      setSavedNotice(null)
                    }}
                    className="min-h-12 w-full rounded-[14px] border border-hairline bg-surface px-4 text-sm font-semibold text-ink focus:border-ink focus:outline-none"
                  >
                    {EWALLET_PROVIDERS.map((ew) => (
                      <option key={ew} value={ew}>
                        {ew}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="profile-ewallet-number"
                    className="block text-xs font-semibold text-ink-muted"
                  >
                    Nomor {ewalletProvider} *
                  </label>
                  <input
                    id="profile-ewallet-number"
                    type="tel"
                    required
                    value={ewalletNumber}
                    onChange={(e) => {
                      setEwalletNumber(e.target.value)
                      setSavedNotice(null)
                    }}
                    placeholder="Contoh: 081234567890"
                    className="min-h-12 w-full rounded-[14px] border border-hairline bg-surface px-4 text-sm tabular-nums text-ink placeholder:text-ink-muted focus:border-ink focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                className="t-press inline-flex min-h-12 w-full sm:w-auto items-center justify-center gap-2 rounded-full bg-ink px-6 text-sm font-semibold text-white shadow-[0_3px_0_rgba(2,6,23,0.28)] hover:bg-ink-hover active:shadow-none"
              >
                <Save className="size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                <span>Simpan Perubahan Profil</span>
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  )
}
