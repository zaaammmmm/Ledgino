import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { ONBOARDING_STEPS } from '@/data/onboardingSteps'
import type { StockPresetItem } from '@/data/onboardingStockPresets'
import { persistOnboardingData } from '@/lib/onboardingSubmit'
import {
  buildKitchenStock,
  createDefaultStockDraft,
  draftFromKitchenStock,
  getStockCategoryTemplates,
  OTHER_STOCK_CATEGORY,
  resolveStockCategoryValue,
  type InitialStockDraft,
} from '@/lib/stockTemplates'
import {
  DEFAULT_UMKM_PROFILE,
  hasSavedUmkmProfile,
  isOnboardingPending,
  loadUmkmProfile,
  type EwalletProvider,
  type UmkmCategory,
  type UmkmSetupProfile,
} from '@/lib/umkmProfile'
import type { KitchenStock } from '@/types/api'

const TOTAL_STEPS = ONBOARDING_STEPS.length

export function useOnboardingFlow() {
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
  const [editingStockId, setEditingStockId] = useState<string | null>(null)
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
    setEditingStockId(null)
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
    setEditingStockId(null)
    setStockDraft((prev) => ({
      ...prev,
      categoryChoice:
        getStockCategoryTemplates(nextCategory)[0] ?? OTHER_STOCK_CATEGORY,
      customCategory: '',
    }))
    setStepError(null)
  }

  function handleApplyPreset(preset: StockPresetItem) {
    setEditingStockId(null)
    setStockDraft((prev) => ({
      ...prev,
      categoryChoice: preset.category,
      customCategory: '',
      menuName: preset.menuName,
      quotaTotal: preset.quotaTotal,
      unitPrice: preset.unitPrice,
    }))
    setStepError(null)
  }

  function resetDraftAfterCommit() {
    setStockDraft((prev) => ({
      ...prev,
      menuName: '',
      customCategory:
        prev.categoryChoice === OTHER_STOCK_CATEGORY ? '' : prev.customCategory,
    }))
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
    const built = buildKitchenStock({
      menuName: cleanName,
      category: resolvedCategory,
      daySlot: stockDraft.daySlot,
      sessionSlot: stockDraft.sessionSlot,
      quotaTotal: stockDraft.quotaTotal,
      unitPriceIdr: stockDraft.unitPrice,
    })

    if (editingStockId) {
      const updated: KitchenStock = { ...built, id: editingStockId }
      setAddedStocks((prev) =>
        prev.map((item) => (item.id === editingStockId ? updated : item)),
      )
      setEditingStockId(null)
      resetDraftAfterCommit()
      setStepError(null)
      return updated
    }

    setAddedStocks((prev) => [...prev, built])
    resetDraftAfterCommit()
    setStepError(null)
    return built
  }

  function handleStartEditStock(stock: KitchenStock) {
    setEditingStockId(stock.id)
    setStockDraft(draftFromKitchenStock(stock, category))
    setStepError(null)
  }

  function handleCancelEditStock() {
    setEditingStockId(null)
    setStockDraft(createDefaultStockDraft(category))
    setStepError(null)
  }

  function handleRemoveStockItem(id: string) {
    setAddedStocks((prev) => prev.filter((item) => item.id !== id))
    if (editingStockId === id) {
      setEditingStockId(null)
      setStockDraft(createDefaultStockDraft(category))
    }
    setStepError(null)
  }

  function handleSkipStockStep() {
    setEditingStockId(null)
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
    if (isSaving || !validateCurrentStep()) return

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

    const result = await persistOnboardingData(profile, addedStocks)
    setIsSaving(false)
    if (result.error) {
      setStepError(result.error)
      return
    }

    navigate('/dashboard', {
      replace: true,
      state: result.wasInitialOnboarding ? { startTour: true } : undefined,
    })
  }

  return {
    step,
    totalSteps: TOTAL_STEPS,
    activeMeta,
    progressPct,
    canReturnToProfile,
    businessName,
    category,
    stockDraft,
    addedStocks,
    editingStockId,
    whatsappNumber,
    ewalletProvider,
    ewalletNumber,
    stepError,
    isSaving,
    navigateToProfile: () => navigate('/profil', { replace: true }),
    setBusinessName: (v: string) => {
      setBusinessName(v)
      setStepError(null)
    },
    handleCategoryChange,
    patchStockDraft: (patch: Partial<InitialStockDraft>) => {
      setStockDraft((prev) => ({ ...prev, ...patch }))
      setStepError(null)
    },
    handleApplyPreset,
    commitStockDraft,
    handleStartEditStock,
    handleCancelEditStock,
    handleRemoveStockItem,
    handleSkipStockStep,
    setWhatsappNumber: (v: string) => {
      setWhatsappNumber(v)
      setStepError(null)
    },
    setEwalletProvider: (v: EwalletProvider) => {
      setEwalletProvider(v)
      setStepError(null)
    },
    setEwalletNumber: (v: string) => {
      setEwalletNumber(v)
      setStepError(null)
    },
    fillDemoExample,
    handleNextOrSubmit,
    handleBack: () => {
      setStepError(null)
      setStep((prev) => Math.max(0, prev - 1))
    },
  }
}
