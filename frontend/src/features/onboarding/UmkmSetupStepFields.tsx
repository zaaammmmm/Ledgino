import { Check } from 'lucide-react'
import { EWALLET_LOGOS } from '@/lib/ewalletLogos'
import {
  EWALLET_PROVIDERS,
  UMKM_CATEGORIES,
  type EwalletProvider,
  type UmkmCategory,
} from '@/lib/umkmProfile'
import type { KitchenStock } from '@/types/api'
import {
  OnboardingInitialStockStep,
  type InitialStockDraft,
} from './OnboardingInitialStockStep'

interface UmkmSetupStepFieldsProps {
  step: number
  businessName: string
  category: UmkmCategory
  stockDraft: InitialStockDraft
  addedStocks: KitchenStock[]
  whatsappNumber: string
  ewalletProvider: EwalletProvider
  ewalletNumber: string
  onBusinessNameChange: (value: string) => void
  onCategoryChange: (value: UmkmCategory) => void
  onStockDraftChange: (patch: Partial<InitialStockDraft>) => void
  onAddStockItem: () => void
  onRemoveStockItem: (id: string) => void
  onSkipStockStep: () => void
  onWhatsappNumberChange: (value: string) => void
  onEwalletProviderChange: (value: EwalletProvider) => void
  onEwalletNumberChange: (value: string) => void
  onFillDemoExample: () => void
}

const UNDERLINE_INPUT_CLASS =
  'onboarding-underline-input w-full border-0 border-b-2 border-hairline bg-transparent px-0 py-3 font-display text-xl sm:text-2xl font-semibold tracking-[-0.02em] text-ink placeholder:font-normal placeholder:text-ink-muted/45 transition-colors focus:border-accent focus:outline-none'

export function UmkmSetupStepFields({
  step,
  businessName,
  category,
  stockDraft,
  addedStocks,
  whatsappNumber,
  ewalletProvider,
  ewalletNumber,
  onBusinessNameChange,
  onCategoryChange,
  onStockDraftChange,
  onAddStockItem,
  onRemoveStockItem,
  onSkipStockStep,
  onWhatsappNumberChange,
  onEwalletProviderChange,
  onEwalletNumberChange,
  onFillDemoExample,
}: UmkmSetupStepFieldsProps) {
  if (step === 0) {
    return (
      <div className="space-y-7">
        <div className="space-y-2">
          <h1
            id="umkm-setup-title"
            className="font-display text-2xl sm:text-[2rem] font-bold leading-[1.12] tracking-[-0.03em] text-ink"
          >
            Apa nama usaha Anda?
          </h1>
          <p className="text-sm text-ink-muted">
            Tampil di halaman beranda dan bon pesanan pembeli.
          </p>
        </div>

        <div className="space-y-3">
          <label
            htmlFor="setup-business-name"
            className="block font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-ink-muted"
          >
            Nama Usaha
          </label>
          <input
            id="setup-business-name"
            type="text"
            autoFocus
            value={businessName}
            onChange={(e) => onBusinessNameChange(e.target.value)}
            placeholder="Dapur Kebuli Ibu Sari"
            className={UNDERLINE_INPUT_CLASS}
          />
          <button
            type="button"
            onClick={onFillDemoExample}
            className="rounded-full text-xs font-medium text-ink-muted underline decoration-hairline underline-offset-4 transition-colors hover:text-ink hover:decoration-ink"
          >
            Pakai contoh: Dapur Kebuli Ibu Sari
          </button>
        </div>
      </div>
    )
  }

  if (step === 1) {
    return (
      <div className="space-y-7">
        <div className="space-y-2">
          <h1
            id="umkm-setup-title"
            className="font-display text-2xl sm:text-[2rem] font-bold leading-[1.12] tracking-[-0.03em] text-ink"
          >
            Kategori usaha Anda?
          </h1>
          <p className="text-sm text-ink-muted">
            Format stok dan jadwal pre-order mengikuti kategori ini.
          </p>
        </div>

        <div
          role="radiogroup"
          aria-label="Kategori Usaha"
          className="divide-y divide-hairline border-y border-hairline"
        >
          {UMKM_CATEGORIES.map((cat, idx) => {
            const isSelected = category === cat
            return (
              <button
                key={cat}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => onCategoryChange(cat)}
                className={`flex min-h-14 w-full items-center justify-between gap-4 rounded-xl px-2 text-left transition-colors ${
                  isSelected
                    ? 'text-ink'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                <span className="flex items-baseline gap-3.5">
                  <span className="font-mono text-[11px] font-semibold text-ink-muted/70 tabular-nums">
                    0{idx + 1}
                  </span>
                  <span
                    className={`text-base ${
                      isSelected ? 'font-bold text-ink' : 'font-medium'
                    }`}
                  >
                    {cat}
                  </span>
                </span>
                <span
                  aria-hidden="true"
                  className={`inline-flex size-5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                    isSelected
                      ? 'border-ink bg-ink text-white'
                      : 'border-hairline bg-transparent'
                  }`}
                >
                  {isSelected && <Check className="size-3" strokeWidth={2.6} />}
                </span>
              </button>
            )
          })}
        </div>
      </div>
    )
  }

  if (step === 2) {
    return (
      <OnboardingInitialStockStep
        businessCategory={category}
        draft={stockDraft}
        addedStocks={addedStocks}
        onDraftChange={onStockDraftChange}
        onAddStockItem={onAddStockItem}
        onRemoveStockItem={onRemoveStockItem}
        onSkipStep={onSkipStockStep}
      />
    )
  }

  if (step === 3) {
    return (
      <div className="space-y-7">
        <div className="space-y-2">
          <h1
            id="umkm-setup-title"
            className="font-display text-2xl sm:text-[2rem] font-bold leading-[1.12] tracking-[-0.03em] text-ink"
          >
            Nomor WhatsApp usaha?
          </h1>
          <p className="text-sm text-ink-muted">
            Dipakai untuk menerima pesanan masuk dan draf balasan pembeli.
          </p>
        </div>

        <div className="space-y-2">
          <label
            htmlFor="setup-whatsapp"
            className="block font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-ink-muted"
          >
            Nomor WhatsApp
          </label>
          <input
            id="setup-whatsapp"
            type="tel"
            autoFocus
            value={whatsappNumber}
            onChange={(e) => onWhatsappNumberChange(e.target.value)}
            placeholder="081234567890"
            className={`${UNDERLINE_INPUT_CLASS} tabular-nums`}
          />
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-7">
      <div className="space-y-2">
        <h1
          id="umkm-setup-title"
          className="font-display text-2xl sm:text-[2rem] font-bold leading-[1.12] tracking-[-0.03em] text-ink"
        >
          E-Wallet penerima transfer?
        </h1>
        <p className="text-sm text-ink-muted">
          Bukti transfer pembeli akan dicocokkan langsung ke mutasi akun ini.
        </p>
      </div>

      <div className="space-y-6">
        <div className="space-y-2.5">
          <span className="block font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-ink-muted">
            Penyedia E-Wallet
          </span>
          <div
            role="radiogroup"
            aria-label="Pilih E-Wallet"
            className="grid grid-cols-2 gap-2.5 sm:grid-cols-3"
          >
            {EWALLET_PROVIDERS.map((ew) => {
              const isSelected = ewalletProvider === ew
              const logo = EWALLET_LOGOS[ew]
              return (
                <button
                  key={ew}
                  type="button"
                  role="radio"
                  aria-label={ew}
                  aria-checked={isSelected}
                  onClick={() => onEwalletProviderChange(ew)}
                  className={`t-press relative flex min-h-12 items-center justify-center gap-2 rounded-[14px] border bg-surface px-3.5 py-2.5 transition-all ${
                    isSelected
                      ? 'border-ink ring-1 ring-ink'
                      : 'border-hairline hover:border-ink/40'
                  }`}
                >
                  <img
                    src={logo.src}
                    alt={ew}
                    draggable={false}
                    className={`${logo.heightClass} w-auto object-contain select-none`}
                  />
                  {logo.showLabel && (
                    <span className="text-xs font-bold tracking-[-0.01em] text-ink">
                      {ew}
                    </span>
                  )}
                  {isSelected && (
                    <span
                      aria-hidden="true"
                      className="absolute -top-1.5 -right-1.5 inline-flex size-4.5 items-center justify-center rounded-full bg-ink text-white"
                    >
                      <Check className="size-2.5" strokeWidth={3} />
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="setup-ewallet-number"
              className="block font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-ink-muted"
            >
              Nomor {ewalletProvider}
            </label>
            {whatsappNumber.trim() &&
              ewalletNumber.trim() !== whatsappNumber.trim() && (
                <button
                  type="button"
                  onClick={() => onEwalletNumberChange(whatsappNumber.trim())}
                  className="rounded-full text-xs font-medium text-accent underline underline-offset-4 hover:text-accent-hover"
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
            onChange={(e) => onEwalletNumberChange(e.target.value)}
            placeholder="081234567890"
            className={`${UNDERLINE_INPUT_CLASS} tabular-nums`}
          />
        </div>
      </div>
    </div>
  )
}
