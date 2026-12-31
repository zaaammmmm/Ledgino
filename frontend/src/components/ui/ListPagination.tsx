import { ChevronLeft, ChevronRight } from 'lucide-react'

function buildPageNumbers(current: number, total: number): Array<number | 'ellipsis'> {
  if (total <= 5) {
    return Array.from({ length: total }, (_, i) => i + 1)
  }
  const pages: Array<number | 'ellipsis'> = [1]
  if (current > 3) pages.push('ellipsis')

  const start = Math.max(2, current - 1)
  const end = Math.min(total - 1, current + 1)
  for (let p = start; p <= end; p += 1) {
    pages.push(p)
  }

  if (current < total - 2) pages.push('ellipsis')
  pages.push(total)
  return pages
}

interface ListPaginationProps {
  page: number
  totalPages: number
  totalItems: number
  startIndex: number
  endIndex: number
  onPageChange: (page: number) => void
  itemLabel?: string
  className?: string
  compact?: boolean
}

export function ListPagination({
  page,
  totalPages,
  totalItems,
  startIndex,
  endIndex,
  onPageChange,
  itemLabel = 'data',
  className = '',
  compact = false,
}: ListPaginationProps) {
  if (totalItems === 0) return null

  const pages = buildPageNumbers(page, totalPages)

  return (
    <nav
      aria-label={`Navigasi halaman ${itemLabel}`}
      className={`flex flex-col gap-3 border-t border-hairline px-4 py-3 sm:flex-row sm:items-center sm:justify-between ${
        compact ? 'sm:px-4' : 'sm:px-6'
      } ${className}`}
    >
      <p className="text-xs font-medium text-ink-muted tabular-nums">
        Menampilkan{' '}
        <strong className="font-semibold text-ink">
          {startIndex}-{endIndex}
        </strong>{' '}
        dari{' '}
        <strong className="font-semibold text-ink">{totalItems}</strong>{' '}
        {itemLabel}
      </p>

      <div className="flex items-center justify-between gap-1.5 sm:justify-end">
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          aria-label="Halaman sebelumnya"
          className="t-press inline-flex min-h-11 items-center justify-center gap-1 rounded-full border border-hairline bg-surface px-3 text-xs font-semibold text-ink transition-colors hover:border-ink hover:bg-canvas disabled:opacity-40"
        >
          <ChevronLeft className="size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
          <span className={compact ? 'sr-only' : 'hidden sm:inline'}>Sebelumnya</span>
        </button>

        <div className="flex items-center gap-1">
          {pages.map((entry, idx) =>
            entry === 'ellipsis' ? (
              <span
                key={`ellipsis-${idx}`}
                aria-hidden="true"
                className="inline-flex min-w-8 items-center justify-center text-xs font-semibold text-ink-muted"
              >
                ...
              </span>
            ) : (
              <button
                key={entry}
                type="button"
                onClick={() => onPageChange(entry)}
                aria-label={`Halaman ${entry}`}
                aria-current={entry === page ? 'page' : undefined}
                className={`t-press inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border text-xs font-semibold tabular-nums transition-colors ${
                  entry === page
                    ? 'border-ink bg-ink text-white'
                    : 'border-hairline bg-surface text-ink hover:border-ink hover:bg-canvas'
                }`}
              >
                {entry}
              </button>
            ),
          )}
        </div>

        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
          aria-label="Halaman berikutnya"
          className="t-press inline-flex min-h-11 items-center justify-center gap-1 rounded-full border border-hairline bg-surface px-3 text-xs font-semibold text-ink transition-colors hover:border-ink hover:bg-canvas disabled:opacity-40"
        >
          <span className={compact ? 'sr-only' : 'hidden sm:inline'}>Berikutnya</span>
          <ChevronRight className="size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
        </button>
      </div>
    </nav>
  )
}
