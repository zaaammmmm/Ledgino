import { useRef, useState } from 'react'
import { Check, ChevronDown, ListChecks, Plus, X } from 'lucide-react'
import {
  ONBOARDING_STOCK_PRESETS,
  type StockPresetItem,
} from '@/data/onboardingStockPresets'
import type { InitialStockDraft } from '@/lib/stockTemplates'
import type { UmkmCategory } from '@/lib/umkmProfile'
import type { KitchenStock } from '@/types/api'
import { OnboardingStockFormFields } from './OnboardingStockFormFields'
import { OnboardingStockListPanel } from './OnboardingStockListPanel'

export interface OnboardingInitialStockStepProps {
  businessCategory: UmkmCategory
  draft: InitialStockDraft
  addedStocks: KitchenStock[]
  editingStockId: string | null
  onDraftChange: (patch: Partial<InitialStockDraft>) => void
  onApplyPreset: (preset: StockPresetItem) => void
  onAddStockItem: () => void
  onEditStockItem: (stock: KitchenStock) => void
  onCancelEditStock: () => void
  onRemoveStockItem: (id: string) => void
  onSkipStep?: () => void
}

export function OnboardingInitialStockStep({
  businessCategory,
  draft,
  addedStocks,
  editingStockId,
  onDraftChange,
  onApplyPreset,
  onAddStockItem,
  onEditStockItem,
  onCancelEditStock,
  onRemoveStockItem,
  onSkipStep,
}: OnboardingInitialStockStepProps) {
  const [isListOpen, setIsListOpen] = useState(false)
  const nameInputRef = useRef<HTMLInputElement>(null)
  const presets = ONBOARDING_STOCK_PRESETS[businessCategory]
  const isEditing = editingStockId !== null

  function handleSelectPreset(preset: StockPresetItem) {
    onApplyPreset(preset)
    requestAnimationFrame(() => nameInputRef.current?.focus())
  }

  function handleStartEdit(stock: KitchenStock) {
    onEditStockItem(stock)
    requestAnimationFrame(() => nameInputRef.current?.focus())
  }

  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <h1
          id="umkm-setup-title"
          className="font-display text-2xl sm:text-[2rem] font-bold leading-[1.12] tracking-[-0.03em] text-ink"
        >
          Tambah stok awal Anda
        </h1>
        <p className="text-sm text-ink-muted">
          Data ini langsung masuk ke halaman Stok, terpisah dari profil usaha.
        </p>
      </div>

      <div className="space-y-2">
        <span className="block font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-ink-muted">
          Isi Cepat Contoh
        </span>
        <div className="flex flex-wrap gap-1.5">
          {presets.map((preset) => (
            <button
              key={preset.menuName}
              type="button"
              onClick={() => handleSelectPreset(preset)}
              className="t-press inline-flex min-h-9 items-center gap-1 rounded-full border border-hairline bg-canvas/70 px-3 text-xs font-medium text-ink transition-colors hover:border-ink/40 hover:bg-surface"
            >
              <Plus
                className="size-3 text-ink-muted"
                strokeWidth={2.2}
                aria-hidden="true"
              />
              <span>{preset.menuName}</span>
            </button>
          ))}
        </div>
      </div>

      {isEditing && (
        <div className="flex items-center justify-between gap-2 rounded-[14px] border border-accent/30 bg-accent-soft/60 px-3.5 py-2 text-xs">
          <span className="font-semibold text-ink">
            Mengubah menu di daftar stok
          </span>
          <button
            type="button"
            onClick={onCancelEditStock}
            className="inline-flex items-center gap-1 rounded-full px-2 py-1 font-semibold text-ink-muted hover:text-ink"
          >
            <X className="size-3.5" aria-hidden="true" />
            <span>Batal</span>
          </button>
        </div>
      )}

      <div className="space-y-4">
        <OnboardingStockFormFields
          businessCategory={businessCategory}
          draft={draft}
          nameInputRef={nameInputRef}
          onDraftChange={onDraftChange}
        />

        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onAddStockItem}
              className={`t-press inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 text-xs font-semibold transition-colors ${
                isEditing
                  ? 'border-accent bg-accent text-white hover:bg-accent-hover'
                  : 'border-hairline bg-canvas text-ink hover:border-ink'
              }`}
            >
              {isEditing ? (
                <Check
                  className="size-3.5"
                  strokeWidth={2.4}
                  aria-hidden="true"
                />
              ) : (
                <Plus
                  className="size-3.5"
                  strokeWidth={2.2}
                  aria-hidden="true"
                />
              )}
              <span>
                {isEditing ? 'Simpan Perubahan' : 'Tambah ke Daftar Stok'}
              </span>
            </button>

            <button
              type="button"
              aria-expanded={isListOpen}
              aria-controls="onboarding-stock-list-panel"
              onClick={() => setIsListOpen((prev) => !prev)}
              className={`t-press inline-flex min-h-11 items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition-colors ${
                isListOpen
                  ? 'border-ink bg-ink text-white'
                  : 'border-hairline bg-surface text-ink hover:border-ink/50'
              }`}
            >
              <ListChecks
                className="size-3.5"
                strokeWidth={2.1}
                aria-hidden="true"
              />
              <span>Daftar Stok</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                  isListOpen
                    ? 'bg-white/20 text-white'
                    : addedStocks.length > 0
                      ? 'bg-ink text-white'
                      : 'bg-canvas text-ink-muted'
                }`}
              >
                {addedStocks.length}
              </span>
              <ChevronDown
                className={`size-3.5 transition-transform duration-200 ${
                  isListOpen ? 'rotate-180' : ''
                }`}
                strokeWidth={2.1}
                aria-hidden="true"
              />
            </button>
          </div>

          {onSkipStep && !isEditing && addedStocks.length === 0 && (
            <button
              type="button"
              onClick={onSkipStep}
              className="min-h-11 rounded-full px-2 text-xs font-medium text-ink-muted underline decoration-hairline underline-offset-4 hover:text-ink hover:decoration-ink"
            >
              Nanti saja
            </button>
          )}
        </div>
      </div>

      {isListOpen && (
        <OnboardingStockListPanel
          businessCategory={businessCategory}
          addedStocks={addedStocks}
          editingStockId={editingStockId}
          onEditStockItem={handleStartEdit}
          onRemoveStockItem={onRemoveStockItem}
        />
      )}
    </div>
  )
}
