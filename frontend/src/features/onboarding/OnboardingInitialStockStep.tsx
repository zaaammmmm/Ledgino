import { Plus, Trash2 } from 'lucide-react'
import { formatIdr, formatSlotLabel } from '@/lib/formatters'
import {
  getStockCategoryTemplates,
  OTHER_STOCK_CATEGORY,
  STOCK_DAY_OPTIONS,
  STOCK_SESSION_OPTIONS,
} from '@/lib/stockTemplates'
import type { UmkmCategory } from '@/lib/umkmProfile'
import type { KitchenStock } from '@/types/api'

export interface InitialStockDraft {
  categoryChoice: string
  customCategory: string
  menuName: string
  daySlot: string
  sessionSlot: string
  quotaTotal: string
  unitPrice: string
}

interface OnboardingInitialStockStepProps {
  businessCategory: UmkmCategory
  draft: InitialStockDraft
  addedStocks: KitchenStock[]
  onDraftChange: (patch: Partial<InitialStockDraft>) => void
  onAddStockItem: () => void
  onRemoveStockItem: (id: string) => void
  onSkipStep?: () => void
}

export function OnboardingInitialStockStep({
  businessCategory,
  draft,
  addedStocks,
  onDraftChange,
  onAddStockItem,
  onRemoveStockItem,
  onSkipStep,
}: OnboardingInitialStockStepProps) {
  const templates = getStockCategoryTemplates(businessCategory)
  const isOtherSelected = draft.categoryChoice === OTHER_STOCK_CATEGORY

  return (
    <div className="space-y-6">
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
              onChange={(e) =>
                onDraftChange({ customCategory: e.target.value })
              }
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
            id="setup-stock-name"
            type="text"
            autoFocus={!isOtherSelected}
            value={draft.menuName}
            onChange={(e) => onDraftChange({ menuName: e.target.value })}
            placeholder="Contoh: Nasi Kebuli Ayam"
            className="min-h-11 w-full rounded-[14px] border border-input-border bg-canvas/55 px-3.5 text-sm font-medium text-ink placeholder:font-normal placeholder:text-ink-muted/70 focus:border-accent focus:bg-surface focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <div className="space-y-1">
            <label
              htmlFor="setup-stock-day"
              className="block text-[11px] font-semibold text-ink-muted"
            >
              Hari
            </label>
            <select
              id="setup-stock-day"
              value={draft.daySlot}
              onChange={(e) => onDraftChange({ daySlot: e.target.value })}
              className="min-h-11 w-full rounded-[14px] border border-input-border bg-surface px-3 text-xs sm:text-sm font-medium text-ink focus:border-accent focus:outline-none"
            >
              {STOCK_DAY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label
              htmlFor="setup-stock-session"
              className="block text-[11px] font-semibold text-ink-muted"
            >
              Sesi
            </label>
            <select
              id="setup-stock-session"
              value={draft.sessionSlot}
              onChange={(e) => onDraftChange({ sessionSlot: e.target.value })}
              className="min-h-11 w-full rounded-[14px] border border-input-border bg-surface px-3 text-xs sm:text-sm font-medium text-ink focus:border-accent focus:outline-none"
            >
              {STOCK_SESSION_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label
              htmlFor="setup-stock-qty"
              className="block text-[11px] font-semibold text-ink-muted"
            >
              Kuota
            </label>
            <input
              id="setup-stock-qty"
              type="number"
              min={1}
              max={500}
              value={draft.quotaTotal}
              onChange={(e) => onDraftChange({ quotaTotal: e.target.value })}
              className="min-h-11 w-full rounded-[14px] border border-input-border bg-canvas/55 px-3 text-sm font-bold tabular-nums text-ink focus:border-accent focus:bg-surface focus:outline-none"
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
              type="number"
              min={1}
              step={500}
              value={draft.unitPrice}
              onChange={(e) => onDraftChange({ unitPrice: e.target.value })}
              className="min-h-11 w-full rounded-[14px] border border-input-border bg-canvas/55 px-3 text-sm font-bold tabular-nums text-ink focus:border-accent focus:bg-surface focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
          <button
            type="button"
            onClick={onAddStockItem}
            className="t-press inline-flex min-h-11 items-center gap-1.5 rounded-full border border-hairline bg-canvas px-4 text-xs font-semibold text-ink hover:border-ink"
          >
            <Plus className="size-3.5" strokeWidth={2.2} aria-hidden="true" />
            <span>Tambah ke Daftar Stok</span>
          </button>

          {onSkipStep && addedStocks.length === 0 && (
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

      {addedStocks.length > 0 && (
        <div className="space-y-2 border-t border-hairline pt-4">
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-ink-muted tabular-nums">
            Stok Siap Masuk ({addedStocks.length})
          </p>
          <ul className="divide-y divide-hairline rounded-[16px] border border-hairline bg-canvas/55">
            {addedStocks.map((st) => (
              <li
                key={st.id}
                className="flex items-center justify-between gap-3 px-3.5 py-2.5"
              >
                <div className="min-w-0 space-y-0.5">
                  <p className="truncate text-sm font-semibold text-ink">
                    {st.menu_name}
                  </p>
                  <p className="truncate text-xs text-ink-muted tabular-nums">
                    {st.category} · {st.quota_total} unit ·{' '}
                    {formatIdr(st.unit_price_idr)} ·{' '}
                    {formatSlotLabel(st.po_slot)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onRemoveStockItem(st.id)}
                  aria-label={`Hapus ${st.menu_name}`}
                  className="inline-flex size-11 shrink-0 items-center justify-center rounded-full text-ink-muted hover:bg-risk-bg hover:text-risk"
                >
                  <Trash2 className="size-4" strokeWidth={1.9} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
