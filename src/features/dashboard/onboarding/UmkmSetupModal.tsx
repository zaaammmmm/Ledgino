import { useState } from 'react'
import type { FormEvent } from 'react'
import { ArrowLeft, ArrowRight, X } from 'lucide-react'
import {
  DEFAULT_UMKM_PROFILE,
  saveUmkmProfile,
  type EwalletProvider,
  type UmkmCategory,
  type UmkmSetupProfile,
} from '@/lib/umkmProfile'
import { BrandMark } from '@/components/BrandMark'
import { UmkmSetupStepFields } from './UmkmSetupStepFields'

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

        <form onSubmit={handleNextOrSubmit} className="space-y-5">
          <div key={step} className="t-panel-swap space-y-4 min-h-[188px]">
            <UmkmSetupStepFields
              step={step}
              businessName={businessName}
              category={category}
              whatsappNumber={whatsappNumber}
              ewalletProvider={ewalletProvider}
              ewalletNumber={ewalletNumber}
              onBusinessNameChange={(v) => {
                setBusinessName(v)
                setStepError(null)
              }}
              onCategoryChange={(v) => {
                setCategory(v)
                setStepError(null)
              }}
              onWhatsappNumberChange={(v) => {
                setWhatsappNumber(v)
                setStepError(null)
              }}
              onEwalletProviderChange={(v) => {
                setEwalletProvider(v)
                setStepError(null)
              }}
              onEwalletNumberChange={(v) => {
                setEwalletNumber(v)
                setStepError(null)
              }}
              onFillDemoExample={fillDemoExample}
            />

            {stepError && (
              <p
                role="alert"
                className="rounded-[12px] border border-risk-border bg-risk-bg px-3.5 py-2.5 text-xs font-semibold text-risk"
              >
                {stepError}
              </p>
            )}
          </div>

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
              <ArrowRight
                className="size-4 shrink-0"
                strokeWidth={2}
                aria-hidden="true"
              />
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
