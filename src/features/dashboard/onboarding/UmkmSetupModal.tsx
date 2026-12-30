import { useState } from 'react'
import type { FormEvent } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Check,
  Palette,
  Phone,
  Shirt,
  ShoppingBasket,
  Store,
  UtensilsCrossed,
  Wallet,
  X,
} from 'lucide-react'
import {
  DEFAULT_UMKM_PROFILE,
  EWALLET_PROVIDERS,
  saveUmkmProfile,
  UMKM_CATEGORIES,
  type EwalletProvider,
  type UmkmCategory,
  type UmkmSetupProfile,
} from '@/lib/umkmProfile'
import { BrandMark } from '@/components/BrandMark'

const CATEGORY_ICONS: Record<UmkmCategory, typeof UtensilsCrossed> = {
  'F&B / Kuliner': UtensilsCrossed,
  'Fashion & Busana': Shirt,
  'Kriya & Kerajinan': Palette,
  'Sembako & Retail': ShoppingBasket,
  'Jasa & Layanan': Briefcase,
}

const TOTAL_STEPS = 4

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
  const [step, setStep] = useState(0)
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
  const [stepError, setStepError] = useState<string | null>(null)

  if (!open) return null

  const progressPct = Math.round(((step + 1) / TOTAL_STEPS) * 100)

  function fillDemoExample() {
    setBusinessName(DEFAULT_UMKM_PROFILE.businessName)
    setCategory(DEFAULT_UMKM_PROFILE.category)
    setWhatsappNumber(DEFAULT_UMKM_PROFILE.whatsappNumber)
    setEwalletProvider(DEFAULT_UMKM_PROFILE.ewalletProvider)
    setEwalletNumber(DEFAULT_UMKM_PROFILE.ewalletNumber)
    setStepError(null)
  }

  function validateCurrentStep(): boolean {
    if (step === 0 && !businessName.trim()) {
      setStepError('Silakan tulis nama usaha Anda terlebih dahulu.')
      return false
    }
    if (step === 2 && !whatsappNumber.trim()) {
      setStepError('Silakan masukkan nomor WhatsApp usaha Anda.')
      return false
    }
    if (step === 3 && !ewalletNumber.trim()) {
      setStepError(`Silakan masukkan nomor ${ewalletProvider} usaha Anda.`)
      return false
    }
    setStepError(null)
    return true
  }

  function handleNextOrSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!validateCurrentStep()) return

    if (step < TOTAL_STEPS - 1) {
      setStep((prev) => prev + 1)
      return
    }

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

  function handleBack() {
    setStepError(null)
    setStep((prev) => Math.max(0, prev - 1))
  }

  return (
    <div className="fixed inset-0 z-[9995] flex items-end sm:items-center justify-center bg-ink/55 p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] sm:p-6 backdrop-blur-[2px]">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="umkm-setup-title"
        className="t-modal-surface w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-[24px] border border-hairline bg-surface p-5 sm:p-6 text-left shadow-[0_24px_60px_rgba(15,23,42,0.32)] space-y-5"
      >
        {/* Header Bar: Brand + Step Count + Skip */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <BrandMark tone="light" size="sm" />
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-accent-soft px-2.5 py-1 text-[11px] font-bold text-accent tabular-nums">
                Langkah {step + 1} / {TOTAL_STEPS}
              </span>
              <button
                type="button"
                onClick={onSkip}
                aria-label="Lewati pengisian sementara"
                className="t-press inline-flex min-h-9 items-center gap-1 rounded-full px-2.5 text-xs font-semibold text-ink-muted hover:bg-canvas hover:text-ink"
              >
                <span>Lewati</span>
                <X className="size-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Step Progress Track */}
          <div
            aria-hidden="true"
            className="h-1.5 w-full overflow-hidden rounded-full bg-canvas"
          >
            <div
              style={{ width: `${progressPct}%` }}
              className="h-full rounded-full bg-accent transition-[width] duration-240 ease-[cubic-bezier(0.22,1,0.36,1)]"
            />
          </div>
        </div>

        {/* One Question at a Time */}
        <form onSubmit={handleNextOrSubmit} className="space-y-5">
          <div key={step} className="t-panel-swap space-y-4 min-h-[188px]">
            {step === 0 && (
              <>
                <div className="space-y-1.5">
                  <span className="inline-flex size-10 items-center justify-center rounded-[12px] bg-accent-soft text-accent">
                    <Store className="size-5" aria-hidden="true" />
                  </span>
                  <h1
                    id="umkm-setup-title"
                    className="font-sans text-xl sm:text-2xl font-bold leading-tight tracking-[-0.025em] text-ink"
                  >
                    Apa nama usaha Anda?
                  </h1>
                  <p className="text-xs sm:text-sm font-medium text-ink-muted">
                    Nama ini akan tampil di halaman beranda dan bon pesanan.
                  </p>
                </div>

                <div className="space-y-2">
                  <label htmlFor="setup-business-name" className="sr-only">
                    Nama Usaha (UMKM)
                  </label>
                  <input
                    id="setup-business-name"
                    type="text"
                    autoFocus
                    value={businessName}
                    onChange={(e) => {
                      setBusinessName(e.target.value)
                      setStepError(null)
                    }}
                    placeholder="Contoh: Dapur Kebuli Ibu Sari"
                    className="min-h-14 w-full rounded-[16px] border border-hairline bg-canvas px-4 text-base font-medium text-ink placeholder:text-ink-muted focus:border-ink focus:bg-surface focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={fillDemoExample}
                    className="t-press inline-flex min-h-9 items-center gap-1.5 rounded-full border border-hairline bg-canvas px-3 text-xs font-semibold text-ink-muted hover:border-ink/40 hover:text-ink"
                  >
                    <span>Isi contoh otomatis (Dapur Kebuli Ibu Sari)</span>
                  </button>
                </div>
              </>
            )}

            {step === 1 && (
              <>
                <div className="space-y-1.5">
                  <h1
                    id="umkm-setup-title"
                    className="font-sans text-xl sm:text-2xl font-bold leading-tight tracking-[-0.025em] text-ink"
                  >
                    Pilih kategori usaha Anda
                  </h1>
                  <p className="text-xs sm:text-sm font-medium text-ink-muted">
                    Stok dan jenis produk akan disesuaikan otomatis dengan kategori ini.
                  </p>
                </div>

                <div
                  role="radiogroup"
                  aria-label="Kategori Usaha"
                  className="grid grid-cols-1 gap-2"
                >
                  {UMKM_CATEGORIES.map((cat) => {
                    const Icon = CATEGORY_ICONS[cat]
                    const isSelected = category === cat
                    return (
                      <button
                        key={cat}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        onClick={() => {
                          setCategory(cat)
                          setStepError(null)
                        }}
                        className={`t-press flex min-h-12 w-full items-center justify-between gap-3 rounded-[14px] border px-4 py-2.5 text-left ${
                          isSelected
                            ? 'border-ink bg-ink text-white shadow-[0_2px_0_rgba(2,6,23,0.22)]'
                            : 'border-hairline bg-canvas text-ink hover:border-ink/40 hover:bg-surface'
                        }`}
                      >
                        <span className="inline-flex items-center gap-3 text-sm font-semibold">
                          <Icon
                            className={`size-4 shrink-0 ${
                              isSelected ? 'text-focus-dark' : 'text-accent'
                            }`}
                            aria-hidden="true"
                          />
                          <span>{cat}</span>
                        </span>
                        {isSelected && (
                          <Check className="size-4 shrink-0" strokeWidth={2.5} aria-hidden="true" />
                        )}
                      </button>
                    )
                  })}
                </div>
              </>
            )}

            {step === 2 && (
              <>
                <div className="space-y-1.5">
                  <span className="inline-flex size-10 items-center justify-center rounded-[12px] bg-accent-soft text-accent">
                    <Phone className="size-5" aria-hidden="true" />
                  </span>
                  <h1
                    id="umkm-setup-title"
                    className="font-sans text-xl sm:text-2xl font-bold leading-tight tracking-[-0.025em] text-ink"
                  >
                    Nomor WhatsApp usaha Anda?
                  </h1>
                  <p className="text-xs sm:text-sm font-medium text-ink-muted">
                    Dipakai untuk membaca pesan pesanan masuk dan mengirim balasan ke pembeli.
                  </p>
                </div>

                <div className="space-y-2">
                  <label htmlFor="setup-whatsapp" className="sr-only">
                    No HP (WhatsApp)
                  </label>
                  <input
                    id="setup-whatsapp"
                    type="tel"
                    autoFocus
                    value={whatsappNumber}
                    onChange={(e) => {
                      setWhatsappNumber(e.target.value)
                      setStepError(null)
                    }}
                    placeholder="Contoh: 081234567890"
                    className="min-h-14 w-full rounded-[16px] border border-hairline bg-canvas px-4 text-base font-medium tabular-nums text-ink placeholder:text-ink-muted focus:border-ink focus:bg-surface focus:outline-none"
                  />
                </div>
              </>
            )}

            {step === 3 && (
              <>
                <div className="space-y-1.5">
                  <span className="inline-flex size-10 items-center justify-center rounded-[12px] bg-accent-soft text-accent">
                    <Wallet className="size-5" aria-hidden="true" />
                  </span>
                  <h1
                    id="umkm-setup-title"
                    className="font-sans text-xl sm:text-2xl font-bold leading-tight tracking-[-0.025em] text-ink"
                  >
                    E-Wallet untuk terima transfer?
                  </h1>
                  <p className="text-xs sm:text-sm font-medium text-ink-muted">
                    Pilih e-wallet usaha agar bukti transfer pembeli otomatis dicocokkan ke mutasi.
                  </p>
                </div>

                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="setup-ewallet-provider"
                      className="block text-xs font-semibold text-ink-muted"
                    >
                      Pilih E-Wallet
                    </label>
                    <select
                      id="setup-ewallet-provider"
                      value={ewalletProvider}
                      onChange={(e) => {
                        setEwalletProvider(e.target.value as EwalletProvider)
                        setStepError(null)
                      }}
                      className="min-h-12 w-full rounded-[14px] border border-hairline bg-canvas px-4 text-sm font-semibold text-ink focus:border-ink focus:bg-surface focus:outline-none"
                    >
                      {EWALLET_PROVIDERS.map((ew) => (
                        <option key={ew} value={ew}>
                          {ew}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor="setup-ewallet-number"
                        className="block text-xs font-semibold text-ink-muted"
                      >
                        Nomor {ewalletProvider}
                      </label>
                      {whatsappNumber.trim() &&
                        ewalletNumber.trim() !== whatsappNumber.trim() && (
                          <button
                            type="button"
                            onClick={() => {
                              setEwalletNumber(whatsappNumber.trim())
                              setStepError(null)
                            }}
                            className="text-[11px] font-bold text-accent hover:text-accent-hover underline"
                          >
                            Samakan dengan WA
                          </button>
                        )}
                    </div>
                    <input
                      id="setup-ewallet-number"
                      type="tel"
                      autoFocus
                      value={ewalletNumber}
                      onChange={(e) => {
                        setEwalletNumber(e.target.value)
                        setStepError(null)
                      }}
                      placeholder="Contoh: 081234567890"
                      className="min-h-14 w-full rounded-[16px] border border-hairline bg-canvas px-4 text-base font-medium tabular-nums text-ink placeholder:text-ink-muted focus:border-ink focus:bg-surface focus:outline-none"
                    />
                  </div>
                </div>
              </>
            )}

            {stepError && (
              <p
                role="alert"
                className="rounded-[12px] border border-risk-border bg-risk-bg px-3.5 py-2.5 text-xs font-semibold text-risk"
              >
                {stepError}
              </p>
            )}
          </div>

          {/* Thumb-Ready Step Controls (48px tall, 8px gap) */}
          <div className="flex items-center gap-2 border-t border-hairline pt-4">
            {step > 0 && (
              <button
                type="button"
                onClick={handleBack}
                className="t-press inline-flex min-h-12 items-center justify-center gap-1.5 rounded-full border border-hairline bg-surface px-4 text-sm font-semibold text-ink hover:border-ink/40 hover:bg-canvas"
              >
                <ArrowLeft className="size-4 shrink-0" aria-hidden="true" />
                <span>Kembali</span>
              </button>
            )}

            <button
              type="submit"
              className="t-press inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full bg-ink px-6 text-sm font-semibold text-white shadow-[0_3px_0_rgba(2,6,23,0.28)] hover:bg-ink-hover active:shadow-none"
            >
              <span>
                {step < TOTAL_STEPS - 1
                  ? 'Lanjut'
                  : 'Simpan & Masuk Dashboard'}
              </span>
              <ArrowRight className="size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
