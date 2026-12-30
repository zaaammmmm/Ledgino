import { useEffect, useState } from 'react'
import type { CSSProperties, FormEvent } from 'react'
import { Plus, X } from 'lucide-react'
import { formatSlotLabel } from '@/lib/formatters'
import {
  buildKitchenStock,
  getStockCategoryTemplates,
  OTHER_STOCK_CATEGORY,
  resolveStockCategoryValue,
  STOCK_DAY_OPTIONS,
  STOCK_SESSION_OPTIONS,
} from '@/lib/stockTemplates'
import type { UmkmCategory } from '@/lib/umkmProfile'
import type { KitchenStock } from '@/types/api'

interface AddStockDrawerProps {
  isOpen: boolean
  businessCategory: UmkmCategory
  onClose: () => void
  onCreateStock: (
    stock: KitchenStock,
    feedbackMessage: string,
  ) => Promise<void> | void
}

export function AddStockDrawer({
  isOpen,
  businessCategory,
  onClose,
  onCreateStock,
}: AddStockDrawerProps) {
  const templates = getStockCategoryTemplates(businessCategory)
  const [stockMenuName, setStockMenuName] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string>(
    templates[0] ?? OTHER_STOCK_CATEGORY,
  )
  const [customCategoryInput, setCustomCategoryInput] = useState('')
  const [stockDaySlot, setStockDaySlot] = useState('SABTU')
  const [stockSessionSlot, setStockSessionSlot] = useState('PAGI')
  const [stockQuotaTotal, setStockQuotaTotal] = useState('15')
  const [stockUnitPrice, setStockUnitPrice] = useState('45000')
  const [formError, setFormError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    if (!isOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isOpen, onClose])

  if (!isOpen) return null

  const activeChoice =
    selectedCategory === OTHER_STOCK_CATEGORY ||
    templates.includes(selectedCategory)
      ? selectedCategory
      : (templates[0] ?? OTHER_STOCK_CATEGORY)
  const isOtherSelected = activeChoice === OTHER_STOCK_CATEGORY

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (isSubmitting) return

    const cleanName = stockMenuName.trim()
    if (!cleanName) {
      setFormError('Silakan tulis nama produk terlebih dahulu.')
      return
    }
    const cleanCategory = resolveStockCategoryValue(
      activeChoice,
      customCategoryInput,
    )
    if (!cleanCategory) {
      setFormError('Silakan tulis kategori stok lainnya.')
      return
    }
    const parsedPrice = Math.round(Number(stockUnitPrice))
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      setFormError('Harga per unit harus lebih dari Rp0.')
      return
    }

    const newStock = buildKitchenStock({
      menuName: cleanName,
      category: cleanCategory,
      daySlot: stockDaySlot,
      sessionSlot: stockSessionSlot,
      quotaTotal: stockQuotaTotal,
      unitPriceIdr: parsedPrice,
    })

    setFormError(null)
    setIsSubmitting(true)
    try {
      await onCreateStock(
        newStock,
        `Stok "${newStock.menu_name}" (${newStock.category} · ${newStock.quota_total} unit · ${formatSlotLabel(newStock.po_slot)}) berhasil ditambahkan.`,
      )
      setStockMenuName('')
      if (isOtherSelected) {
        setCustomCategoryInput('')
      }
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : 'Gagal menyimpan stok ke server. Coba lagi.',
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div
      className="t-modal-backdrop fixed inset-0 z-50 flex items-end bg-ink/50 p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] backdrop-blur-[2px] lg:static lg:inset-auto lg:z-auto lg:block lg:bg-transparent lg:p-0 lg:backdrop-blur-none lg:animate-none"
      onClick={onClose}
    >
      <section
        data-surface="dark"
        aria-label="Form Tambah Stok Produk"
        onClick={(e) => e.stopPropagation()}
        style={{ '--t-origin': 'top right' } as CSSProperties}
        className="t-modal-surface lg:t-collapse-in w-full max-h-[86dvh] overflow-y-auto lg:max-h-none lg:overflow-visible rounded-[22px] bg-night p-5 sm:p-6 text-on-night space-y-5 shadow-[0_24px_60px_rgba(15,23,42,0.4)] lg:shadow-none"
      >
        <div className="flex items-start justify-between gap-3 border-b border-white/14 pb-4">
          <div className="space-y-0.5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-focus-dark">
              Input Stok · {businessCategory}
            </p>
            <h2 className="text-base sm:text-xl font-bold tracking-[-0.02em] text-white">
              Tambah Stok Produk Baru
            </h2>
          </div>
          <button
            type="button"
            aria-label="Tutup form tambah stok"
            onClick={onClose}
            className="t-press inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white hover:bg-white/20"
          >
            <X className="size-4" strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <span
              id="add-stock-category-label"
              className="block text-xs font-semibold text-on-night-muted"
            >
              Kategori Stok *
            </span>
            <div
              role="radiogroup"
              aria-labelledby="add-stock-category-label"
              className="flex flex-wrap gap-2"
            >
              {templates.map((tpl) => {
                const isSelected = activeChoice === tpl
                return (
                  <button
                    key={tpl}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => {
                      setSelectedCategory(tpl)
                      setFormError(null)
                    }}
                    className={`t-press inline-flex min-h-11 items-center rounded-full border px-3.5 text-xs font-semibold transition-colors ${
                      isSelected
                        ? 'border-white bg-white text-ink'
                        : 'border-white/18 bg-white/6 text-white hover:border-white/40'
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
                onClick={() => {
                  setSelectedCategory(OTHER_STOCK_CATEGORY)
                  setFormError(null)
                }}
                className={`t-press inline-flex min-h-11 items-center rounded-full border px-3.5 text-xs font-semibold transition-colors ${
                  isOtherSelected
                    ? 'border-white bg-white text-ink'
                    : 'border-white/18 bg-white/6 text-white hover:border-white/40'
                }`}
              >
                Lainnya
              </button>
            </div>
          </div>

          <div
            className={`grid grid-cols-1 gap-4 ${
              isOtherSelected ? 'sm:grid-cols-2' : ''
            }`}
          >
            {isOtherSelected && (
              <div className="space-y-1.5">
                <label
                  htmlFor="add-stock-custom-category"
                  className="block text-xs font-semibold text-on-night-muted"
                >
                  Tulis Kategori Lainnya *
                </label>
                <input
                  id="add-stock-custom-category"
                  type="text"
                  required
                  autoFocus
                  value={customCategoryInput}
                  onChange={(e) => {
                    setCustomCategoryInput(e.target.value)
                    setFormError(null)
                  }}
                  placeholder="Contoh: Frozen Food, Paket Bundling"
                  className="min-h-12 w-full rounded-[14px] border border-white/18 bg-white/6 px-4 text-sm text-white placeholder:text-on-night-muted/70 focus:border-focus-dark focus:outline-none"
                />
              </div>
            )}

            <div className="space-y-1.5">
              <label
                htmlFor="add-stock-name"
                className="block text-xs font-semibold text-on-night-muted"
              >
                Nama Produk / Menu *
              </label>
              <input
                id="add-stock-name"
                type="text"
                required
                autoFocus={!isOtherSelected}
                value={stockMenuName}
                onChange={(e) => {
                  setStockMenuName(e.target.value)
                  setFormError(null)
                }}
                placeholder="Contoh: Nasi Kebuli Kambing"
                className="min-h-12 w-full rounded-[14px] border border-white/18 bg-white/6 px-4 text-sm text-white placeholder:text-on-night-muted/70 focus:border-focus-dark focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="space-y-1.5">
              <label
                htmlFor="add-stock-day"
                className="block text-xs font-semibold text-on-night-muted"
              >
                Hari Jadwal *
              </label>
              <select
                id="add-stock-day"
                value={stockDaySlot}
                onChange={(e) => setStockDaySlot(e.target.value)}
                className="min-h-12 w-full rounded-[14px] border border-white/18 bg-night-card px-3 text-sm font-medium text-white focus:border-focus-dark focus:outline-none"
              >
                {STOCK_DAY_OPTIONS.map((opt) => (
                  <option
                    key={opt.value}
                    value={opt.value}
                    className="bg-night"
                  >
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="add-stock-session"
                className="block text-xs font-semibold text-on-night-muted"
              >
                Sesi *
              </label>
              <select
                id="add-stock-session"
                value={stockSessionSlot}
                onChange={(e) => setStockSessionSlot(e.target.value)}
                className="min-h-12 w-full rounded-[14px] border border-white/18 bg-night-card px-3 text-sm font-medium text-white focus:border-focus-dark focus:outline-none"
              >
                {STOCK_SESSION_OPTIONS.map((opt) => (
                  <option
                    key={opt.value}
                    value={opt.value}
                    className="bg-night"
                  >
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="add-stock-qty"
                className="block text-xs font-semibold text-on-night-muted"
              >
                Jumlah Stok *
              </label>
              <input
                id="add-stock-qty"
                type="number"
                min={1}
                max={500}
                required
                value={stockQuotaTotal}
                onChange={(e) => setStockQuotaTotal(e.target.value)}
                className="min-h-12 w-full rounded-[14px] border border-white/18 bg-white/6 px-3.5 text-sm font-bold tabular-nums text-white focus:border-focus-dark focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="add-stock-price"
                className="block text-xs font-semibold text-on-night-muted"
              >
                Harga / Unit (Rp) *
              </label>
              <input
                id="add-stock-price"
                type="number"
                min={1}
                step={500}
                required
                value={stockUnitPrice}
                onChange={(e) => setStockUnitPrice(e.target.value)}
                className="min-h-12 w-full rounded-[14px] border border-white/18 bg-white/6 px-3.5 text-sm font-bold tabular-nums text-white focus:border-focus-dark focus:outline-none"
              />
            </div>
          </div>

          {formError && (
            <p role="alert" className="text-xs font-semibold text-red-300">
              {formError}
            </p>
          )}

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-1">
            <button
              type="submit"
              disabled={isSubmitting}
              className="t-press inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-white px-6 text-sm font-semibold text-ink hover:bg-canvas disabled:opacity-60 whitespace-nowrap"
            >
              <Plus className="size-4" strokeWidth={2.2} aria-hidden="true" />
              <span>{isSubmitting ? 'Menyimpan...' : 'Simpan Stok'}</span>
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}
