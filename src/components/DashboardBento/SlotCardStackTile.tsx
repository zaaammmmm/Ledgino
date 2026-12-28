import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import type { KitchenStock } from '../../types/api'
import { formatIdr, formatSlotLabel } from './helpers'

interface SlotCardStackTileProps {
  stocks: KitchenStock[]
}

const CARD_TONES = [
  'bg-night text-on-night',
  'bg-night-card text-on-night',
  'bg-ink-muted text-on-night',
] as const

export function SlotCardStackTile({ stocks }: SlotCardStackTileProps) {
  const visibleStocks = useMemo(() => stocks.slice(0, 3), [stocks])
  const [frontId, setFrontId] = useState<string | null>(null)

  const orderedStocks = useMemo(() => {
    if (visibleStocks.length === 0) return []
    const activeId =
      frontId && visibleStocks.some((s) => s.id === frontId)
        ? frontId
        : visibleStocks[0].id
    const others = visibleStocks.filter((s) => s.id !== activeId)
    const active = visibleStocks.find((s) => s.id === activeId)!
    return [...others, active]
  }, [frontId, visibleStocks])

  const frontStock = orderedStocks.at(-1) ?? null
  const peekOffset = 38
  const depth = Math.max(0, orderedStocks.length - 1)

  return (
    <section
      aria-label="Kartu Jadwal Masak"
      className="relative flex min-w-0 flex-col overflow-hidden rounded-[22px] border border-hairline bg-surface p-5"
    >
      <header className="mb-3 flex items-center justify-between gap-2">
        <div>
          <h2 className="whitespace-nowrap text-base font-semibold text-ink">
            Jadwal Masak{' '}
            <span className="font-mono text-xs font-normal text-ink-muted">
              ({stocks.length})
            </span>
          </h2>
          {stocks.length > 1 && (
            <p className="text-xs text-ink-muted">Ketuk kartu lain untuk ganti</p>
          )}
        </div>
        <Link
          to="/stok"
          className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-end whitespace-nowrap px-1 text-xs font-semibold text-accent hover:text-accent-hover underline"
        >
          Semua
        </Link>
      </header>

      {orderedStocks.length === 0 || !frontStock ? (
        <div className="flex flex-1 flex-col items-center justify-center rounded-[14px] bg-canvas px-4 py-8 text-center">
          <p className="text-sm font-medium text-ink">Belum ada jadwal masak</p>
          <p className="mt-1 text-xs text-ink-muted">
            Jadwal PO akan tampil otomatis di sini.
          </p>
        </div>
      ) : (
        <div className="relative -mx-5 -mb-5 flex flex-1 flex-col justify-end overflow-hidden pt-1">
          <div className="relative px-4">
            {orderedStocks.map((stock, pos) => {
              const fromFront = orderedStocks.length - 1 - pos
              const isFront = fromFront === 0
              const toneIndex = visibleStocks.findIndex((s) => s.id === stock.id)
              const toneClass =
                CARD_TONES[Math.max(0, toneIndex) % CARD_TONES.length]

              return (
                <button
                  key={stock.id}
                  type="button"
                  data-surface="dark"
                  onClick={() => !isFront && setFrontId(stock.id)}
                  aria-pressed={isFront}
                  aria-label={`${formatSlotLabel(stock.po_slot)} ${stock.menu_name}, sisa ${stock.quota_remaining} box${isFront ? ', sedang dipilih' : ', tekan untuk melihat detail'}`}
                  className={`absolute left-1/2 block w-[calc(100%-32px)] rounded-[14px] border border-white/15 p-4 text-left transition-all duration-[520ms] ease-[cubic-bezier(0.34,1.25,0.64,1)] ${toneClass}`}
                  style={{
                    top: (depth - fromFront) * peekOffset,
                    zIndex: pos + 1,
                    transform: `translateX(-50%) scale(${1 - fromFront * 0.05})`,
                    transformOrigin: 'top center',
                    cursor: isFront ? 'default' : 'pointer',
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-bold">
                      {formatSlotLabel(stock.po_slot)}
                    </span>
                    <span className="shrink-0 rounded-full bg-white/14 px-2.5 py-0.5 text-xs font-semibold tabular-nums text-focus-dark">
                      Sisa {stock.quota_remaining}
                    </span>
                  </div>
                  <p className="mt-2 truncate text-xs text-white/85">
                    {stock.menu_name}
                  </p>
                  <p className="mt-3 font-mono text-xs font-medium tabular-nums text-white/90">
                    {stock.quota_allocated} / {stock.quota_total} box terisi
                  </p>
                </button>
              )
            })}

            {/* Spacer maintaining natural stack height */}
            <div
              aria-hidden="true"
              className="invisible"
              style={{ marginTop: depth * peekOffset, height: 112 }}
            />
          </div>

          {/* Crisp light frosted bottom tray displaying selected slot details */}
          <div
            aria-live="polite"
            className="relative z-10 flex items-end justify-between gap-3 border-t border-hairline bg-surface/92 px-5 py-4 backdrop-blur-xs"
          >
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-ink">
                {frontStock.menu_name}
              </p>
              <p className="mt-0.5 text-xs text-ink-muted tabular-nums">
                {formatSlotLabel(frontStock.po_slot)} ·{' '}
                {formatIdr(frontStock.unit_price_idr)}/box
              </p>
            </div>
            <p className="shrink-0 font-display text-lg font-bold tabular-nums text-accent">
              Sisa {frontStock.quota_remaining}
            </p>
          </div>
        </div>
      )}
    </section>
  )
}
