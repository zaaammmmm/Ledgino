import type { CategoryBreakdownItem } from '@/lib/stockBank/stockBankMetrics'

interface StockCategoryStripProps {
  categoryBreakdown: CategoryBreakdownItem[]
  totalRemaining: number
  selectedCategory: string
  onSelectCategory: (category: string) => void
}

export function StockCategoryStrip({
  categoryBreakdown,
  totalRemaining,
  selectedCategory,
  onSelectCategory,
}: StockCategoryStripProps) {
  if (categoryBreakdown.length === 0) return null

  return (
    <section
      aria-label="Stok Tersedia per Kategori"
      className="rounded-[20px] border border-hairline bg-surface p-4 space-y-2.5"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-xs sm:text-sm font-bold text-ink">
          Stok Tersedia per Kategori
        </h2>
        <span className="text-[11px] font-semibold text-ink-muted tabular-nums">
          {categoryBreakdown.length} kategori
        </span>
      </div>
      <div className="t-scroll-strip -mx-1 flex gap-2 overflow-x-auto px-1">
        <button
          type="button"
          onClick={() => onSelectCategory('ALL')}
          className={`t-press inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border px-3.5 text-xs font-semibold tabular-nums ${
            selectedCategory === 'ALL'
              ? 'border-ink bg-ink text-white'
              : 'border-hairline bg-canvas text-ink hover:border-ink/40'
          }`}
        >
          <span>Semua</span>
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
              selectedCategory === 'ALL'
                ? 'bg-white/20 text-white'
                : 'bg-surface text-ink-muted'
            }`}
          >
            {totalRemaining}
          </span>
        </button>

        {categoryBreakdown.map((cat) => {
          const isSelected = selectedCategory === cat.category
          return (
            <button
              key={cat.category}
              type="button"
              onClick={() =>
                onSelectCategory(isSelected ? 'ALL' : cat.category)
              }
              className={`t-press inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border px-3.5 text-xs font-semibold tabular-nums ${
                isSelected
                  ? 'border-accent bg-accent text-white'
                  : 'border-hairline bg-canvas text-ink hover:border-accent/50'
              }`}
            >
              <span>{cat.category}</span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                  isSelected
                    ? 'bg-white/20 text-white'
                    : 'bg-accent-soft text-accent'
                }`}
              >
                {cat.remaining} tersedia
              </span>
            </button>
          )
        })}
      </div>
    </section>
  )
}
