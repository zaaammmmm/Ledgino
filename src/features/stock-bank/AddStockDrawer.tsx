import { useState } from 'react'
import type { CSSProperties, FormEvent } from 'react'
import { Plus, X } from 'lucide-react'
import { formatSlotLabel } from '@/lib/formatters'
import type { KitchenStock } from '@/types/api'

interface AddStockDrawerProps {
  isOpen: boolean
  categorySuggestions: string[]
  onClose: () => void
  onCreateStock: (stock: KitchenStock, feedbackMessage: string) => void
}

export function AddStockDrawer({
  isOpen,
  categorySuggestions,
  onClose,
  onCreateStock,
}: AddStockDrawerProps) {
  const [stockMenuName, setStockMenuName] = useState('')
  const [stockCategoryInput, setStockCategoryInput] = useState('Makanan Berat')
  const [stockDaySlot, setStockDaySlot] = useState('SABTU')
  const [stockSessionSlot, setStockSessionSlot] = useState('PAGI')
  const [stockQuotaTotal, setStockQuotaTotal] = useState('15')
  const [stockUnitPrice, setStockUnitPrice] = useState('45000')

  if (!isOpen) return null

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const cleanName = stockMenuName.trim()
    if (!cleanName) return
    const qty = Math.max(1, Math.round(Number(stockQuotaTotal) || 1))
    const price = Math.max(0, Math.round(Number(stockUnitPrice) || 0))
    const cleanCategory = stockCategoryInput.trim() || 'Produk Utama'
    const poSlot = `${stockDaySlot}_${stockSessionSlot}`
    const skuPrefix =
      cleanName
        .replace(/[^A-Za-z0-9]/g, '')
        .slice(0, 6)
        .toUpperCase() || 'STK'

    const newStock: KitchenStock = {
      id: `stk-custom-${Date.now()}`,
      sku_code: `${skuPrefix}-${stockDaySlot.slice(0, 2)}${stockSessionSlot.slice(0, 1)}`,
      menu_name: cleanName,
      category: cleanCategory,
      po_slot: poSlot,
      unit_price_idr: price,
      quota_total: qty,
      quota_allocated: 0,
      quota_remaining: qty,
      updated_at: new Date().toISOString(),
    }

    setStockMenuName('')
    onCreateStock(
      newStock,
      `Stok "${cleanName}" (${qty} unit · ${formatSlotLabel(poSlot)}) berhasil ditambahkan.`,
    )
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
              Input Stok Usaha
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
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
                autoFocus
                value={stockMenuName}
                onChange={(e) => setStockMenuName(e.target.value)}
                placeholder="Contoh: Nasi Kebuli Kambing"
                className="min-h-12 w-full rounded-[14px] border border-white/18 bg-white/6 px-4 text-sm text-white placeholder:text-on-night-muted/70 focus:border-focus-dark focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="add-stock-category"
                className="block text-xs font-semibold text-on-night-muted"
              >
                Kategori Stok *
              </label>
              <input
                id="add-stock-category"
                type="text"
                required
                list="stock-category-suggestions"
                value={stockCategoryInput}
                onChange={(e) => setStockCategoryInput(e.target.value)}
                placeholder="Contoh: Makanan Berat"
                className="min-h-12 w-full rounded-[14px] border border-white/18 bg-white/6 px-4 text-sm text-white placeholder:text-on-night-muted/70 focus:border-focus-dark focus:outline-none"
              />
              <datalist id="stock-category-suggestions">
                {categorySuggestions.map((cat) => (
                  <option key={cat} value={cat} />
                ))}
                <option value="Makanan Berat" />
                <option value="Camilan & Dimsum" />
                <option value="Minuman" />
                <option value="Produk Utama" />
              </datalist>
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
                <option value="SENIN" className="bg-night">Senin</option>
                <option value="SELASA" className="bg-night">Selasa</option>
                <option value="RABU" className="bg-night">Rabu</option>
                <option value="KAMIS" className="bg-night">Kamis</option>
                <option value="JUMAT" className="bg-night">Jumat</option>
                <option value="SABTU" className="bg-night">Sabtu</option>
                <option value="MINGGU" className="bg-night">Minggu</option>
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
                <option value="PAGI" className="bg-night">Pagi</option>
                <option value="SIANG" className="bg-night">Siang</option>
                <option value="SORE" className="bg-night">Sore</option>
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
                min={0}
                step={500}
                required
                value={stockUnitPrice}
                onChange={(e) => setStockUnitPrice(e.target.value)}
                className="min-h-12 w-full rounded-[14px] border border-white/18 bg-white/6 px-3.5 text-sm font-bold tabular-nums text-white focus:border-focus-dark focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-1">
            <button
              type="submit"
              className="t-press inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-white px-6 text-sm font-semibold text-ink hover:bg-canvas whitespace-nowrap"
            >
              <Plus className="size-4" strokeWidth={2.2} aria-hidden="true" />
              <span>Simpan Stok</span>
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}
