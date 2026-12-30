import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import {
  CheckCircle2,
  LogOut,
  Pencil,
  Phone,
  Save,
  Store,
  Tag,
  Wallet,
  X,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { CountUpNumber } from '@/components/ui/CountUpNumber'
import { useWorkspace } from '@/context/workspace-context'
import { clearToken } from '@/lib/auth'
import {
  DEFAULT_UMKM_PROFILE,
  EWALLET_PROVIDERS,
  getBusinessInitials,
  loadUmkmProfile,
  OPEN_UMKM_SETUP_EVENT,
  saveUmkmProfile,
  UMKM_CATEGORIES,
  UMKM_PROFILE_UPDATED_EVENT,
  type EwalletProvider,
  type UmkmCategory,
  type UmkmSetupProfile,
} from '@/lib/umkmProfile'

export function ProfilePage() {
  const navigate = useNavigate()
  const { workspace } = useWorkspace()

  const [savedProfile, setSavedProfile] = useState<UmkmSetupProfile>(
    () => loadUmkmProfile() ?? DEFAULT_UMKM_PROFILE,
  )
  const [isEditing, setIsEditing] = useState(false)

  const [businessName, setBusinessName] = useState(savedProfile.businessName)
  const [category, setCategory] = useState<UmkmCategory>(savedProfile.category)
  const [whatsappNumber, setWhatsappNumber] = useState(
    savedProfile.whatsappNumber,
  )
  const [ewalletProvider, setEwalletProvider] = useState<EwalletProvider>(
    savedProfile.ewalletProvider,
  )
  const [ewalletNumber, setEwalletNumber] = useState(savedProfile.ewalletNumber)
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
      setBusinessName(next.businessName)
      setCategory(next.category)
      setWhatsappNumber(next.whatsappNumber)
      setEwalletProvider(next.ewalletProvider)
      setEwalletNumber(next.ewalletNumber)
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
    setBusinessName(savedProfile.businessName)
    setCategory(savedProfile.category)
    setWhatsappNumber(savedProfile.whatsappNumber)
    setEwalletProvider(savedProfile.ewalletProvider)
    setEwalletNumber(savedProfile.ewalletNumber)
    setSavedNotice(null)
    setIsEditing(true)
  }

  function cancelEditing() {
    setBusinessName(savedProfile.businessName)
    setCategory(savedProfile.category)
    setWhatsappNumber(savedProfile.whatsappNumber)
    setEwalletProvider(savedProfile.ewalletProvider)
    setEwalletNumber(savedProfile.ewalletNumber)
    setIsEditing(false)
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
    setSavedProfile(nextProfile)
    setIsEditing(false)
    setSavedNotice('Profil usaha dan mutasi e-wallet berhasil diperbarui.')
  }

  function handleLogout() {
    clearToken()
    navigate('/login', { replace: true })
  }

  const activeDisplayName = isEditing
    ? businessName.trim() || DEFAULT_UMKM_PROFILE.businessName
    : savedProfile.businessName
  const activeCategory = isEditing ? category : savedProfile.category
  const activeProvider = isEditing
    ? ewalletProvider
    : savedProfile.ewalletProvider
  const activeEwalletNumber = isEditing
    ? ewalletNumber
    : savedProfile.ewalletNumber
  const activeWhatsapp = isEditing
    ? whatsappNumber
    : savedProfile.whatsappNumber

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
            <Store className="size-4 shrink-0 text-accent" strokeWidth={1.9} aria-hidden="true" />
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
        <aside
          data-surface="dark"
          aria-label="Kartu Identitas Usaha UMKM"
          className="rounded-[22px] bg-night p-5 sm:p-6 text-on-night space-y-5 lg:col-span-5"
        >
          <div className="flex items-center gap-4 border-b border-white/14 pb-5">
            <span
              aria-hidden="true"
              className="flex size-16 shrink-0 items-center justify-center rounded-[16px] bg-accent text-lg font-bold tracking-tight text-white"
            >
              {getBusinessInitials(activeDisplayName)}
            </span>
            <div className="min-w-0 space-y-1">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold text-focus-dark">
                <Tag className="size-3 shrink-0" aria-hidden="true" />
                {activeCategory}
              </span>
              <h2 className="truncate font-sans text-lg sm:text-xl font-bold leading-tight text-white">
                {activeDisplayName}
              </h2>
            </div>
          </div>

          <div className="space-y-2.5 tabular-nums">
            <div className="flex items-center justify-between gap-3 rounded-[16px] border border-white/14 bg-white/6 px-4 py-3">
              <div className="flex items-center gap-3 min-w-0">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white/10 text-focus-dark">
                  <Wallet className="size-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold text-on-night-muted">
                    Mutasi E-Wallet ({activeProvider})
                  </p>
                  <p className="truncate text-sm font-bold text-white">
                    {activeEwalletNumber.trim() || 'Belum diisi'}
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
                    {activeWhatsapp.trim() || 'Belum diisi'}
                  </p>
                </div>
              </div>
            </div>
          </div>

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

        <section
          data-tour="profile-card"
          aria-labelledby="profile-form-heading"
          className="rounded-[22px] border border-hairline bg-surface p-5 sm:p-6 space-y-5 lg:col-span-7"
        >
          <div className="flex items-center justify-between gap-3 border-b border-hairline pb-4">
            <div className="min-w-0">
              <h2
                id="profile-form-heading"
                className="text-base sm:text-lg font-bold text-ink"
              >
                Data Usaha UMKM
              </h2>
              <p className="text-xs font-medium text-ink-muted">
                {isEditing
                  ? 'Ubah data di bawah lalu tekan Simpan Perubahan.'
                  : 'Tekan ikon pensil di kanan jika ingin mengubah data usaha.'}
              </p>
            </div>

            {!isEditing ? (
              <button
                type="button"
                onClick={startEditing}
                aria-label="Ubah data usaha UMKM"
                title="Ubah Data Usaha"
                className="t-press inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-full border border-hairline bg-canvas px-4 text-xs sm:text-sm font-semibold text-ink hover:border-ink hover:bg-surface"
              >
                <Pencil className="size-4 text-accent shrink-0" strokeWidth={2} aria-hidden="true" />
                <span>Ubah</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={cancelEditing}
                aria-label="Batalkan perubahan"
                className="t-press inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-full border border-hairline bg-surface px-4 text-xs font-semibold text-ink-muted hover:border-ink hover:text-ink"
              >
                <X className="size-4 shrink-0" aria-hidden="true" />
                <span>Batal</span>
              </button>
            )}
          </div>

          {savedNotice && !isEditing && (
            <div
              role="status"
              className="flex items-center gap-2 rounded-[14px] border border-safe-border bg-safe-bg px-4 py-3 text-xs sm:text-sm font-semibold text-safe"
            >
              <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
              <span>{savedNotice}</span>
            </div>
          )}

          {!isEditing ? (
            <dl
              key="view-mode"
              className="t-panel-swap divide-y divide-hairline rounded-[16px] border border-hairline bg-canvas/55 px-4 sm:px-5"
            >
              <div className="flex flex-col gap-1 py-4 sm:flex-row sm:items-center sm:justify-between">
                <dt className="text-xs font-semibold text-ink-muted">
                  Nama Usaha (UMKM)
                </dt>
                <dd className="text-sm sm:text-base font-bold text-ink">
                  {savedProfile.businessName}
                </dd>
              </div>

              <div className="flex flex-col gap-1 py-4 sm:flex-row sm:items-center sm:justify-between">
                <dt className="text-xs font-semibold text-ink-muted">
                  Kategori Usaha
                </dt>
                <dd className="inline-flex w-fit items-center gap-1.5 rounded-full bg-accent-soft px-3 py-1 text-xs font-bold text-accent">
                  <Tag className="size-3 shrink-0" aria-hidden="true" />
                  <span>{savedProfile.category}</span>
                </dd>
              </div>

              <div className="flex flex-col gap-1 py-4 sm:flex-row sm:items-center sm:justify-between">
                <dt className="text-xs font-semibold text-ink-muted">
                  No HP (WhatsApp)
                </dt>
                <dd className="text-sm sm:text-base font-bold text-ink tabular-nums">
                  {savedProfile.whatsappNumber || 'Belum diisi'}
                </dd>
              </div>

              <div className="flex flex-col gap-1 py-4 sm:flex-row sm:items-center sm:justify-between">
                <dt className="text-xs font-semibold text-ink-muted">
                  Mutasi E-Wallet
                </dt>
                <dd className="flex flex-wrap items-center gap-2 tabular-nums">
                  <span className="rounded-full border border-hairline bg-surface px-2.5 py-0.5 text-xs font-bold text-ink">
                    {savedProfile.ewalletProvider}
                  </span>
                  <span className="text-sm sm:text-base font-bold text-ink">
                    {savedProfile.ewalletNumber || 'Belum diisi'}
                  </span>
                </dd>
              </div>
            </dl>
          ) : (
            <form
              key="edit-mode"
              onSubmit={handleSubmit}
              className="t-panel-swap space-y-4"
            >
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
                    autoFocus
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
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
                    onChange={(e) =>
                      setCategory(e.target.value as UmkmCategory)
                    }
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
                  onChange={(e) => setWhatsappNumber(e.target.value)}
                  placeholder="Contoh: 081234567890"
                  className="min-h-12 w-full rounded-[14px] border border-hairline bg-canvas px-4 text-sm tabular-nums text-ink placeholder:text-ink-muted focus:border-ink focus:bg-surface focus:outline-none"
                />
              </div>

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
                      onChange={(e) =>
                        setEwalletProvider(e.target.value as EwalletProvider)
                      }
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
                      onChange={(e) => setEwalletNumber(e.target.value)}
                      placeholder="Contoh: 081234567890"
                      className="min-h-12 w-full rounded-[14px] border border-hairline bg-surface px-4 text-sm tabular-nums text-ink placeholder:text-ink-muted focus:border-ink focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={cancelEditing}
                  className="t-press inline-flex min-h-12 items-center justify-center rounded-full border border-hairline bg-surface px-5 text-sm font-semibold text-ink hover:border-ink/40 hover:bg-canvas"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="t-press inline-flex min-h-12 flex-1 sm:flex-none items-center justify-center gap-2 rounded-full bg-ink px-6 text-sm font-semibold text-white shadow-[0_3px_0_rgba(2,6,23,0.28)] hover:bg-ink-hover active:shadow-none"
                >
                  <Save className="size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                  <span>Simpan Perubahan</span>
                </button>
              </div>
            </form>
          )}
        </section>
      </div>
    </div>
  )
}
