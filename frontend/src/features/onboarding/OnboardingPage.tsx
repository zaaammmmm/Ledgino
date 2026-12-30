import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { resetTourSeen } from '@/data/dashboard/onboardingTourSteps'
import { ONBOARDING_STEPS } from '@/data/onboardingSteps'
import {
  appendCustomStocks,
  buildKitchenStock,
  createStockApi,
  getStockCategoryTemplates,
  OTHER_STOCK_CATEGORY,
  resolveStockCategoryValue,
} from '@/lib/stockTemplates'
import { ApiError } from '@/lib/http'
import {
  clearOnboardingPending,
  DEFAULT_UMKM_PROFILE,
  hasSavedUmkmProfile,
  isOnboardingPending,
  loadUmkmProfile,
  saveUmkmProfile,
  syncUmkmProfileToApi,
  type EwalletProvider,
  type UmkmCategory,
  type UmkmSetupProfile,
} from '@/lib/umkmProfile'
import type { KitchenStock } from '@/types/api'
import { BrandMark } from '@/components/BrandMark'
import type { InitialStockDraft } from './OnboardingInitialStockStep'
import { UmkmSetupStepFields } from './UmkmSetupStepFields'

const TOTAL_STEPS = ONBOARDING_STEPS.length

function createDefaultStockDraft(category: UmkmCategory): InitialStockDraft {
  return {
    categoryChoice: getStockCategoryTemplates(category)[0] ?? OTHER_STOCK_CATEGORY,
    customCategory: '',
    menuName: '',
    daySlot: 'SABTU',
    sessionSlot: 'PAGI',
    quotaTotal: '15',
    unitPrice: '45000',
  }
}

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
  const [stockDraft, setStockDraft] = useState<InitialStockDraft>(() =>
    createDefaultStockDraft(existingProfile?.category ?? 'F&B / Kuliner'),
  )
  const [addedStocks, setAddedStocks] = useState<KitchenStock[]>([])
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
  const [isSaving, setIsSaving] = useState(false)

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
    setStockDraft({
      ...createDefaultStockDraft(DEFAULT_UMKM_PROFILE.category),
      menuName: 'Nasi Kebuli Ayam',
      quotaTotal: '18',
      unitPrice: '45000',
    })
    setWhatsappNumber(DEFAULT_UMKM_PROFILE.whatsappNumber)
    setEwalletProvider(DEFAULT_UMKM_PROFILE.ewalletProvider)
    setEwalletNumber(DEFAULT_UMKM_PROFILE.ewalletNumber)
    setStepError(null)
  }

  function handleCategoryChange(nextCategory: UmkmCategory) {
    setCategory(nextCategory)
    setStockDraft((prev) => ({
      ...prev,
      categoryChoice:
        getStockCategoryTemplates(nextCategory)[0] ?? OTHER_STOCK_CATEGORY,
      customCategory: '',
    }))
    setStepError(null)
  }

  function commitStockDraft(): KitchenStock | null {
    const cleanName = stockDraft.menuName.trim()
    if (!cleanName) {
      setStepError('Silakan tulis nama produk terlebih dahulu.')
      return null
    }
    const resolvedCategory = resolveStockCategoryValue(
      stockDraft.categoryChoice,
      stockDraft.customCategory,
    )
    if (!resolvedCategory) {
      setStepError('Silakan tulis nama kategori stok lainnya.')
      return null
    }
    const created = buildKitchenStock({
      menuName: cleanName,
      category: resolvedCategory,
      daySlot: stockDraft.daySlot,
      sessionSlot: stockDraft.sessionSlot,
      quotaTotal: stockDraft.quotaTotal,
      unitPriceIdr: stockDraft.unitPrice,
    })
    setAddedStocks((prev) => [...prev, created])
    setStockDraft((prev) => ({
      ...prev,
      menuName: '',
      customCategory:
        prev.categoryChoice === OTHER_STOCK_CATEGORY ? '' : prev.customCategory,
    }))
    setStepError(null)
    return created
  }

  function handleRemoveStockItem(id: string) {
    setAddedStocks((prev) => prev.filter((item) => item.id !== id))
    setStepError(null)
  }

  function handleSkipStockStep() {
    setStepError(null)
    setStep(3)
  }

  function validateCurrentStep(): boolean {
    if (step === 0 && !businessName.trim()) {
      setStepError('Silakan tulis nama usaha Anda terlebih dahulu.')
      return false
    }
    if (step === 2) {
      if (stockDraft.menuName.trim()) {
        return commitStockDraft() !== null
      }
      if (addedStocks.length === 0) {
        setStepError(
          'Tambahkan minimal 1 stok produk awal, atau tekan "Nanti saja".',
        )
        return false
      }
    }
    if (step === 3 && !whatsappNumber.trim()) {
      setStepError('Silakan masukkan nomor WhatsApp usaha Anda.')
      return false
    }
    if (step === 4 && !ewalletNumber.trim()) {
      setStepError(`Silakan masukkan nomor ${ewalletProvider} usaha Anda.`)
      return false
    }
    setStepError(null)
    return true
  }

  async function handleNextOrSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (isSaving) return
    if (!validateCurrentStep()) return

    if (step < TOTAL_STEPS - 1) {
      setStep((prev) => prev + 1)
      return
    }

    setIsSaving(true)
    setStepError(null)

    const profile: UmkmSetupProfile = {
      businessName: businessName.trim() || DEFAULT_UMKM_PROFILE.businessName,
      category,
      whatsappNumber: whatsappNumber.trim(),
      ewalletProvider,
      ewalletNumber: ewalletNumber.trim(),
    }

    try {
      await syncUmkmProfileToApi(profile)
    } catch (err) {
      if (err instanceof ApiError && err.status === 400) {
        setStepError(err.message)
        setIsSaving(false)
        return
      }
      saveUmkmProfile(profile)
    }

    if (addedStocks.length > 0) {
      const offlinePending: KitchenStock[] = []
      for (const item of addedStocks) {
        try {
          await createStockApi(item)
        } catch (err) {
          if (err instanceof ApiError && err.status === 409) {
            // Stock with identical sku_code + po_slot already exists in DB.
            continue
          }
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
    setIsSaving(false)
    navigate('/dashboard', {
      replace: true,
      state: wasInitialOnboarding ? { startTour: true } : undefined,
    })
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
          aria-label="Ledgino, Beranda"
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
            {activeMeta.num} / 0{TOTAL_STEPS}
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
                stockDraft={stockDraft}
                addedStocks={addedStocks}
                whatsappNumber={whatsappNumber}
                ewalletProvider={ewalletProvider}
                ewalletNumber={ewalletNumber}
                onBusinessNameChange={(v) => {
                  setBusinessName(v)
                  setStepError(null)
                }}
                onCategoryChange={handleCategoryChange}
                onStockDraftChange={(patch) => {
                  setStockDraft((prev) => ({ ...prev, ...patch }))
                  setStepError(null)
                }}
                onAddStockItem={() => {
                  commitStockDraft()
                }}
                onRemoveStockItem={handleRemoveStockItem}
                onSkipStockStep={handleSkipStockStep}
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
              disabled={isSaving}
              className="nav-btn-wipe t-press inline-flex min-h-12 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-ink px-5 text-sm font-semibold text-white disabled:opacity-65 sm:px-6"
            >
              <span>{isSaving ? 'Menyimpan...' : activeMeta.nextCta}</span>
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
