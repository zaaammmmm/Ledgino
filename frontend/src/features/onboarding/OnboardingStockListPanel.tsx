import { useMemo, useState } from 'react'
import { Pencil, Trash2 } from 'lucide-react'
import { formatIdr, formatSlotLabel } from '@/lib/formatters'
import { ListPagination } from '@/components/ui/ListPagination'
import { usePagination } from '@/hooks/usePagination'
import {
  getStockCategoryTemplates,
  OTHER_STOCK_CATEGORY,
} from '@/lib/stockTemplates'
import type { UmkmCategory } from '@/lib/umkmProfile'
import type { KitchenStock } from '@/types/api'

const ALL_FILTER = '__ALL__'

interface OnboardingStockListPanelProps {
  businessCategory: UmkmCategory
  addedStocks: KitchenStock[]
  editingStockId: string | null
  onEditStockItem: (stock: KitchenStock) => void
  onRemoveStockItem: (id: string) => void
}

export function OnboardingStockListPanel({
  businessCategory,
  addedStocks,
  editingStockId,
  onEditStockItem,
  onRemoveStockItem,
}: OnboardingStockListPanelProps) {
  const templates = getStockCategoryTemplates(businessCategory)
  const [selectedFilter, setSelectedFilter] = useState<string>(ALL_FILTER)

  const activeFilter =
    selectedFilter === ALL_FILTER ||
    selectedFilter === OTHER_STOCK_CATEGORY ||
    templates.includes(selectedFilter)
      ? selectedFilter
      : ALL_FILTER

  const counts = useMemo(() => {
    const map = new Map<string, number>()
    let otherCount = 0
    for (const st of addedStocks) {
      if (templates.includes(st.category)) {
        map.set(st.category, (map.get(st.category) ?? 0) + 1)
      } else {
        otherCount += 1
      }
    }
    return { byTemplate: map, otherCount }
  }, [addedStocks, templates])

  const filteredStocks = useMemo(() => {
    if (activeFilter === ALL_FILTER) return addedStocks
    if (activeFilter === OTHER_STOCK_CATEGORY) {
      return addedStocks.filter((st) => !templates.includes(st.category))
    }
    return addedStocks.filter((st) => st.category === activeFilter)
  }, [activeFilter, addedStocks, templates])

  const pagination = usePagination(filteredStocks, 4, activeFilter)

  const totalQuota = useMemo(
    () => addedStocks.reduce((sum, st) => sum + st.quota_total, 0),
    [addedStocks],
  )

  const filterTabs = [
    { key: ALL_FILTER, label: 'Semua', count: addedStocks.length },
    ...templates.map((tpl) => ({
      key: tpl,
      label: tpl,
      count: counts.byTemplate.get(tpl) ?? 0,
    })),
    { key: OTHER_STOCK_CATEGORY, label: 'Lainnya', count: counts.otherCount },
  ]

  const activeTabLabel =
    filterTabs.find((t) => t.key === activeFilter)?.label ?? 'Semua'

  return (
    <div
      id="onboarding-stock-list-panel"
      className="t-collapse-in space-y-3 rounded-[18px] border border-hairline bg-canvas/55 p-3.5 sm:p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-ink-muted">
          Daftar Semua Menu
        </p>
        <span className="font-mono text-[11px] font-semibold text-ink tabular-nums">
          {addedStocks.length} menu · {totalQuota} unit
        </span>
      </div>

      <div
        role="tablist"
        aria-label="Filter kategori daftar stok"
        className="flex flex-wrap gap-1.5"
      >
        {filterTabs.map((tab) => {
          const isActive = activeFilter === tab.key
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setSelectedFilter(tab.key)}
              className={`t-press inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold tabular-nums transition-colors ${
                isActive
                  ? 'border-ink bg-ink text-white'
                  : 'border-hairline bg-surface text-ink-muted hover:border-ink/40 hover:text-ink'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold ${
                  isActive
                    ? 'bg-white/20 text-white'
                    : 'bg-canvas text-ink-muted'
                }`}
              >
                {tab.count}
              </span>
            </button>
          )
        })}
      </div>

      {addedStocks.length === 0 ? (
        <div className="rounded-[14px] border border-dashed border-hairline bg-surface/80 px-4 py-5 text-center space-y-1">
          <p className="text-xs font-semibold text-ink">
            Belum ada menu di daftar stok.
          </p>
          <p className="text-xs text-ink-muted">
            Pilih contoh menu di atas atau tulis nama produk, lalu tekan Tambah
            ke Daftar Stok.
          </p>
        </div>
      ) : filteredStocks.length === 0 ? (
        <div className="rounded-[14px] border border-dashed border-hairline bg-surface/80 px-4 py-4 text-center space-y-1">
          <p className="text-xs font-semibold text-ink">
            Belum ada menu di kategori {activeTabLabel}.
          </p>
          <p className="text-xs text-ink-muted">
            Pilih tab Semua untuk melihat menu lain, atau tambahkan menu baru di
            form atas.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-[14px] border border-hairline bg-surface">
          <ul className="divide-y divide-hairline">
            {pagination.pageItems.map((st) => {
            const isEditing = editingStockId === st.id
            return (
              <li
                key={st.id}
                className={`flex items-center justify-between gap-2 px-3 py-2.5 transition-colors ${
                  isEditing ? 'bg-accent-soft/55' : ''
                }`}
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-1.5">
                    <p className="truncate text-sm font-semibold text-ink">
                      {st.menu_name}
                    </p>
                    {isEditing && (
                      <span className="shrink-0 rounded-full bg-accent px-2 py-0.5 text-[10px] font-bold text-white">
                        Diedit
                      </span>
                    )}
                  </div>
                  <p className="text-xs leading-snug text-ink-muted tabular-nums">
                    <span>{st.category}</span>
                    <span> · {st.quota_total} unit</span>
                    <span> · {formatIdr(st.unit_price_idr)}</span>
                    <span className="block sm:inline">
                      <span className="hidden sm:inline"> · </span>
                      {formatSlotLabel(st.po_slot)}
                    </span>
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-0.5">
                  <button
                    type="button"
                    onClick={() => onEditStockItem(st)}
                    aria-label={`Ubah ${st.menu_name}`}
                    title="Ubah menu"
                    className={`inline-flex size-10 items-center justify-center rounded-full transition-colors ${
                      isEditing
                        ? 'bg-accent text-white'
                        : 'text-ink-muted hover:bg-canvas hover:text-ink'
                    }`}
                  >
                    <Pencil className="size-3.5" strokeWidth={2} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemoveStockItem(st.id)}
                    aria-label={`Hapus ${st.menu_name}`}
                    title="Hapus menu"
                    className="inline-flex size-10 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-risk-bg hover:text-risk"
                  >
                    <Trash2 className="size-3.5" strokeWidth={2} aria-hidden="true" />
                  </button>
                </div>
              </li>
            )
          })}
          </ul>
          <ListPagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            totalItems={pagination.totalItems}
            startIndex={pagination.startIndex}
            endIndex={pagination.endIndex}
            onPageChange={pagination.setPage}
            itemLabel="menu"
            compact
          />
        </div>
      )}
    </div>
  )
}
