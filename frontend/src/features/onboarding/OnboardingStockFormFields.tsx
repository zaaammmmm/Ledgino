import type { RefObject } from 'react'
import { formatGroupedDigits } from '@/lib/formatters'
import {
  getStockCategoryTemplates,
  OTHER_STOCK_CATEGORY,
  STOCK_DAY_OPTIONS,
  STOCK_SESSION_OPTIONS,
  type InitialStockDraft,
} from '@/lib/stockTemplates'
import type { UmkmCategory } from '@/lib/umkmProfile'
import { OnboardingSelect } from './OnboardingSelect'

interface OnboardingStockFormFieldsProps {
  businessCategory: UmkmCategory
  draft: InitialStockDraft
  nameInputRef: RefObject<HTMLInputElement | null>
  onDraftChange: (patch: Partial<InitialStockDraft>) => void
}

export function OnboardingStockFormFields({
  businessCategory,
  draft,
  nameInputRef,
  onDraftChange,
}: OnboardingStockFormFieldsProps) {
  const templates = getStockCategoryTemplates(businessCategory)
  const isOtherSelected = draft.categoryChoice === OTHER_STOCK_CATEGORY

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <span
          id="onboarding-stock-cat-label"
          className="block font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-ink-muted"
        >
          Kategori Stok · {businessCategory}
        </span>
        <div
          role="radiogroup"
          aria-labelledby="onboarding-stock-cat-label"
          className="flex flex-wrap gap-2"
        >
          {templates.map((tpl) => {
            const isSelected = draft.categoryChoice === tpl
            return (
              <button
                key={tpl}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() =>
                  onDraftChange({ categoryChoice: tpl, customCategory: '' })
                }
                className={`t-press inline-flex min-h-11 items-center rounded-full border px-3.5 text-xs font-semibold transition-colors ${
                  isSelected
                    ? 'border-ink bg-ink text-white'
                    : 'border-hairline bg-canvas text-ink hover:border-ink/40'
                }`}
              >
                {tpl}
              </button>
            )
          })}
          <button
            type="button"
            role="radio"
            aria-checked={isOtherSelected}
            onClick={() =>
              onDraftChange({ categoryChoice: OTHER_STOCK_CATEGORY })
            }
            className={`t-press inline-flex min-h-11 items-center rounded-full border px-3.5 text-xs font-semibold transition-colors ${
              isOtherSelected
                ? 'border-ink bg-ink text-white'
                : 'border-hairline bg-canvas text-ink hover:border-ink/40'
            }`}
          >
            Lainnya
          </button>
        </div>
      </div>

      {isOtherSelected && (
        <div className="space-y-1.5">
          <label
            htmlFor="setup-stock-custom-category"
            className="block text-xs font-semibold text-ink"
          >
            Tulis Kategori Lainnya
          </label>
          <input
            id="setup-stock-custom-category"
            type="text"
            autoFocus
            value={draft.customCategory}
            onChange={(e) => onDraftChange({ customCategory: e.target.value })}
            placeholder="Contoh: Frozen Food, Paket Bundling"
            className="min-h-11 w-full rounded-[14px] border border-input-border bg-canvas/55 px-3.5 text-sm text-ink placeholder:text-ink-muted/70 focus:border-accent focus:bg-surface focus:outline-none"
          />
        </div>
      )}

      <div className="space-y-1.5">
        <label
          htmlFor="setup-stock-name"
          className="block text-xs font-semibold text-ink"
        >
          Nama Produk
        </label>
        <input
          ref={nameInputRef}
          id="setup-stock-name"
          type="text"
          autoFocus={!isOtherSelected}
          value={draft.menuName}
          onChange={(e) => onDraftChange({ menuName: e.target.value })}
          placeholder="Contoh: Nasi Kebuli Ayam"
          className="min-h-11 w-full rounded-[14px] border border-input-border bg-canvas/55 px-3.5 text-sm font-medium text-ink placeholder:font-normal placeholder:text-ink-muted/70 focus:border-accent focus:bg-surface focus:outline-none"
        />
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-[1.15fr_0.9fr_0.75fr_1.1fr]">
        <OnboardingSelect
          id="setup-stock-day"
          label="Hari"
          value={draft.daySlot}
          options={STOCK_DAY_OPTIONS}
          onChange={(value) => onDraftChange({ daySlot: value })}
        />

        <OnboardingSelect
          id="setup-stock-session"
          label="Sesi"
          value={draft.sessionSlot}
          options={STOCK_SESSION_OPTIONS}
          onChange={(value) => onDraftChange({ sessionSlot: value })}
        />

        <div className="space-y-1">
          <label
            htmlFor="setup-stock-qty"
            className="block text-[11px] font-semibold text-ink-muted"
          >
            Kuota
          </label>
          <input
            id="setup-stock-qty"
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            autoComplete="off"
            maxLength={3}
            placeholder="15"
            value={draft.quotaTotal}
            onChange={(e) => {
              let digits = e.target.value
                .replace(/\D/g, '')
                .replace(/^0+(?=\d)/, '')
              if (digits && Number(digits) > 500) digits = '500'
              onDraftChange({ quotaTotal: digits })
            }}
            className="h-11 w-full rounded-[14px] border border-input-border bg-canvas/55 px-3 text-sm font-bold tabular-nums text-ink placeholder:font-normal placeholder:text-ink-muted/60 focus:border-accent focus:bg-surface focus:outline-none"
          />
        </div>

        <div className="space-y-1">
          <label
            htmlFor="setup-stock-price"
            className="block text-[11px] font-semibold text-ink-muted"
          >
            Harga (Rp)
          </label>
          <input
            id="setup-stock-price"
            type="text"
            inputMode="numeric"
            pattern="[0-9.]*"
            autoComplete="off"
            placeholder="45.000"
            value={formatGroupedDigits(draft.unitPrice)}
            onChange={(e) => {
              const digits = e.target.value
                .replace(/\D/g, '')
                .replace(/^0+(?=\d)/, '')
                .slice(0, 9)
              onDraftChange({ unitPrice: digits })
            }}
            className="h-11 w-full rounded-[14px] border border-input-border bg-canvas/55 px-3 text-sm font-bold tabular-nums text-ink placeholder:font-normal placeholder:text-ink-muted/60 focus:border-accent focus:bg-surface focus:outline-none"
          />
        </div>
      </div>
    </div>
  )
}
