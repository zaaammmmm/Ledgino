import { useState } from 'react'
import type { FormEvent } from 'react'
import { Store, Wallet, X } from 'lucide-react'
import {
  DEFAULT_UMKM_PROFILE,
  EWALLET_PROVIDERS,
  saveUmkmProfile,
  UMKM_CATEGORIES,
  type EwalletProvider,
  type UmkmCategory,
  type UmkmSetupProfile,
} from '../../lib/umkmProfile'
import { BrandMark } from '../BrandMark'

interface UmkmSetupModalProps {
  open: boolean
  initialProfile: UmkmSetupProfile | null
  onSave: (profile: UmkmSetupProfile) => void
  onSkip: () => void
}

export function UmkmSetupModal({
  open,
  initialProfile,
  onSave,
  onSkip,
}: UmkmSetupModalProps) {
  const [businessName, setBusinessName] = useState(
    initialProfile?.businessName ?? '',
  )
  const [category, setCategory] = useState<UmkmCategory>(
    initialProfile?.category ?? 'F&B / Kuliner',
  )
  const [whatsappNumber, setWhatsappNumber] = useState(
    initialProfile?.whatsappNumber ?? '',
  )
  const [ewalletProvider, setEwalletProvider] = useState<EwalletProvider>(
    initialProfile?.ewalletProvider ?? 'GoPay',
  )
  const [ewalletNumber, setEwalletNumber] = useState(
    initialProfile?.ewalletNumber ?? '',
  )

  if (!open) return null

  function fillDemoExample() {
    setBusinessName(DEFAULT_UMKM_PROFILE.businessName)
    setCategory(DEFAULT_UMKM_PROFILE.category)
    setWhatsappNumber(DEFAULT_UMKM_PROFILE.whatsappNumber)
    setEwalletProvider(DEFAULT_UMKM_PROFILE.ewalletProvider)
    setEwalletNumber(DEFAULT_UMKM_PROFILE.ewalletNumber)
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const profile: UmkmSetupProfile = {
      businessName: businessName.trim() || DEFAULT_UMKM_PROFILE.businessName,
      category,
      whatsappNumber: whatsappNumber.trim(),
      ewalletProvider,
      ewalletNumber: ewalletNumber.trim(),
    }
    saveUmkmProfile(profile)
    onSave(profile)
  }

  return (
    <div className="fixed inset-0 z-[9995] flex items-end sm:items-center justify-center bg-ink/55 p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] sm:p-6 backdrop-blur-[2px]">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="umkm-setup-title"
        className="t-modal-surface w-full max-w-lg max-h-[90dvh] overflow-y-auto rounded-[24px] border border-hairline bg-surface p-5 sm:p-6 text-left shadow-[0_24px_60px_rgba(15,23,42,0.32)] space-y-5"
      >
        {/* Top Header */}
        <div className="flex items-start justify-between gap-3 border-b border-hairline pb-4">
          <div className="space-y-1.5">
            <BrandMark tone="light" size="sm" />
            <h1
              id="umkm-setup-title"
              className="font-sans text-xl sm:text-2xl font-bold leading-tight tracking-[-0.025em] text-ink"
            >
              Lengkapi Data Usaha Anda
            </h1>
            <p className="text-xs sm:text-sm font-medium text-ink-muted">
              Isi singkat agar stok, kategori produk, dan mutasi e-wallet langsung menyesuaikan usaha Anda.
            </p>
          </div>
          <button
            type="button"
            onClick={onSkip}
            aria-label="Lewati pengisian sementara"
            className="t-press inline-flex min-h-10 shrink-0 items-center gap-1 rounded-full px-2.5 text-xs font-semibold text-ink-muted hover:bg-canvas hover:text-ink"
          >
            <span>Lewati</span>
            <X className="size-3.5" aria-hidden="true" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="setup-business-name"
                className="block text-xs font-semibold text-ink"
              >
                Nama Usaha (UMKM) *
              </label>
              <input
                id="setup-business-name"
                type="text"
                required
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                placeholder="Contoh: Dapur Kebuli Ibu Sari"
                className="min-h-12 w-full rounded-[14px] border border-hairline bg-canvas px-4 text-sm text-ink placeholder:text-ink-muted focus:border-ink focus:bg-surface focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="setup-category"
                className="block text-xs font-semibold text-ink"
              >
                Kategori Usaha *
              </label>
              <select
                id="setup-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as UmkmCategory)}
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
              htmlFor="setup-whatsapp"
              className="block text-xs font-semibold text-ink"
            >
              No HP (WhatsApp) *
            </label>
            <input
              id="setup-whatsapp"
              type="tel"
              required
              value={whatsappNumber}
              onChange={(e) => setWhatsappNumber(e.target.value)}
              placeholder="Contoh: 081234567890"
              className="min-h-12 w-full rounded-[14px] border border-hairline bg-canvas px-4 text-sm tabular-nums text-ink placeholder:text-ink-muted focus:border-ink focus:bg-surface focus:outline-none"
            />
          </div>

          {/* E-Wallet Section (Dropdown + Nomor E-Wallet) */}
          <div className="rounded-[16px] border border-hairline bg-canvas/70 p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-ink">
              <Wallet className="size-4 text-accent shrink-0" aria-hidden="true" />
              <span>Mutasi E-Wallet Usaha</span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label
                  htmlFor="setup-ewallet-provider"
                  className="block text-xs font-semibold text-ink-muted"
                >
                  Pilih E-Wallet *
                </label>
                <select
                  id="setup-ewallet-provider"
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
                  htmlFor="setup-ewallet-number"
                  className="block text-xs font-semibold text-ink-muted"
                >
                  Nomor {ewalletProvider} *
                </label>
                <input
                  id="setup-ewallet-number"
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

          {/* Action Buttons (48px tall, 8px gap) */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-2">
            <button
              type="button"
              onClick={fillDemoExample}
              className="t-press inline-flex min-h-12 items-center justify-center gap-1.5 rounded-full border border-hairline bg-canvas px-4 text-xs font-semibold text-ink hover:border-ink/40 whitespace-nowrap"
            >
              <Store className="size-4 text-accent shrink-0" aria-hidden="true" />
              <span>Isi Contoh Cepat</span>
            </button>

            <button
              type="submit"
              className="t-press inline-flex min-h-12 flex-1 items-center justify-center rounded-full bg-ink px-6 text-sm font-semibold text-white shadow-[0_3px_0_rgba(2,6,23,0.28)] hover:bg-ink-hover active:shadow-none"
            >
              Simpan &amp; Masuk Dashboard
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
