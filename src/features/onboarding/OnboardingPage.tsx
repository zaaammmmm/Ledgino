import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { ONBOARDING_STEPS } from '@/data/onboardingSteps'
import {
  clearOnboardingPending,
  DEFAULT_UMKM_PROFILE,
  hasSavedUmkmProfile,
  isOnboardingPending,
  loadUmkmProfile,
  saveUmkmProfile,
  type EwalletProvider,
  type UmkmCategory,
  type UmkmSetupProfile,
} from '@/lib/umkmProfile'
import { BrandMark } from '@/components/BrandMark'
import { UmkmSetupStepFields } from './UmkmSetupStepFields'

const TOTAL_STEPS = ONBOARDING_STEPS.length

export function OnboardingPage() {
  const navigate = useNavigate()
  const existingProfile = loadUmkmProfile()
  const canReturnToProfile = hasSavedUmkmProfile() && !isOnboardingPending()

  const [step, setStep] = useState(0)
  const [businessName, setBusinessName] = useState(
    existingProfile?.businessName ?? '',
  )
  const [category, setCategory] = useState<UmkmCategory>(
    existingProfile?.category ?? 'F&B / Kuliner',
  )
  const [whatsappNumber, setWhatsappNumber] = useState(
    existingProfile?.whatsappNumber ?? '',
  )
  const [ewalletProvider, setEwalletProvider] = useState<EwalletProvider>(
    existingProfile?.ewalletProvider ?? 'GoPay',
  )
  const [ewalletNumber, setEwalletNumber] = useState(
    existingProfile?.ewalletNumber ?? '',
  )
  const [stepError, setStepError] = useState<string | null>(null)

  useEffect(() => {
    document.title = 'Lengkapi Profil Usaha | Ledgino'
    return () => {
      document.title = 'Ledgino'
    }
  }, [])

  const activeMeta = ONBOARDING_STEPS[step]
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
    clearOnboardingPending()
    navigate('/dashboard', { replace: true })
  }

  function handleBack() {
    setStepError(null)
    setStep((prev) => Math.max(0, prev - 1))
  }

  return (
    <div className="landing-font-unified relative flex min-h-dvh flex-col bg-canvas text-ink">
      {/* Hairline progress bar across top edge */}
      <div
        aria-hidden="true"
        className="fixed inset-x-0 top-0 z-30 h-[2px] bg-hairline/70"
      >
        <div
          style={{ width: `${progressPct}%` }}
          className="h-full bg-ink transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
        />
      </div>

      <header className="mx-auto flex w-full max-w-[540px] items-center justify-between gap-3 px-4 pt-[calc(1.25rem+env(safe-area-inset-top,0px))] pb-3 sm:px-6 sm:pt-8">
        <Link
          to="/"
          aria-label="Ledgino — Beranda"
          className="inline-flex min-h-10 items-center no-underline"
        >
          <BrandMark tone="light" size="sm" />
        </Link>

        {canReturnToProfile ? (
          <button
            type="button"
            onClick={() => navigate('/profil', { replace: true })}
            className="rounded-full px-2 py-1 text-xs font-semibold text-ink-muted transition-colors hover:text-ink"
          >
            Kembali ke Profil
          </button>
        ) : (
          <span className="font-mono text-xs font-medium text-ink-muted tabular-nums">
            {activeMeta.num} / 04
          </span>
        )}
      </header>

      <main className="mx-auto flex w-full max-w-[540px] flex-1 flex-col justify-center px-4 py-4 pb-[calc(2rem+env(safe-area-inset-bottom,0px))] sm:px-6">
        <form
          onSubmit={handleNextOrSubmit}
          className="space-y-8 rounded-[24px] border border-hairline bg-surface p-6 shadow-[0_14px_38px_rgba(15,23,42,0.06)] sm:p-10"
        >
          <div className="space-y-4">
            <p className="font-mono text-xs font-medium tracking-[0.06em] uppercase text-accent tabular-nums">
              {activeMeta.num} · {activeMeta.label}
            </p>

            <div key={step} className="t-panel-swap space-y-4">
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
                  className="text-xs font-semibold text-risk"
                >
                  {stepError}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 pt-2">
            {step > 0 ? (
              <button
                type="button"
                onClick={handleBack}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-2 text-sm font-semibold text-ink-muted transition-colors hover:text-ink"
              >
                <ArrowLeft className="size-4 shrink-0" aria-hidden="true" />
                <span>Kembali</span>
              </button>
            ) : (
              <span aria-hidden="true" />
            )}

            <button
              type="submit"
              className="nav-btn-wipe t-press inline-flex min-h-12 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-ink px-5 text-sm font-semibold text-white sm:px-6"
            >
              <span>{activeMeta.nextCta}</span>
              <ArrowRight
                className="nav-btn-arrow size-4 shrink-0"
                strokeWidth={2}
                aria-hidden="true"
              />
            </button>
          </div>
        </form>
      </main>
    </div>
  )
}
