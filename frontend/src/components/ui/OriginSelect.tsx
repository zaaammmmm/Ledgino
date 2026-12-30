import { useEffect, useId, useRef, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { Check, ChevronDown } from 'lucide-react'

export interface OriginSelectOption<T extends string> {
  value: T
  label: string
  count?: number
  dotClass?: string
}

interface OriginSelectProps<T extends string> {
  ariaLabel: string
  value: T
  options: ReadonlyArray<OriginSelectOption<NoInfer<T>>>
  onChange: (value: T) => void
  align?: 'left' | 'right'
  leadingIcon?: ReactNode
  className?: string
}

/**
 * Origin-anchored dropdown menu: emerges smoothly from the tapped trigger button
 * (200ms ease-out, 50ms staggered options, scale 0.96 spring press).
 */
export function OriginSelect<T extends string>({
  ariaLabel,
  value,
  options,
  onChange,
  align = 'left',
  leadingIcon,
  className = '',
}: OriginSelectProps<T>) {
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const listboxId = useId()

  const activeOption =
    options.find((opt) => opt.value === value) ?? options[0]

  useEffect(() => {
    if (!open) return

    const onPointerDown = (e: PointerEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }

    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  const originStyle: CSSProperties = {
    '--t-origin': align === 'right' ? 'top right' : 'top left',
  } as CSSProperties

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listboxId}
        onClick={() => setOpen((prev) => !prev)}
        className={`t-press inline-flex min-h-12 sm:min-h-11 w-full items-center justify-between gap-2 rounded-full border px-4 text-xs font-semibold text-ink ${
          open
            ? 'border-ink bg-surface'
            : 'border-hairline bg-canvas hover:border-ink/40'
        }`}
      >
        <span className="inline-flex items-center gap-2 min-w-0 truncate">
          {leadingIcon}
          {activeOption?.dotClass && (
            <span
              className={`size-2 shrink-0 rounded-full ${activeOption.dotClass}`}
              aria-hidden="true"
            />
          )}
          <span className="truncate">
            {activeOption?.label}
            {activeOption?.count !== undefined ? ` (${activeOption.count})` : ''}
          </span>
        </span>
        <ChevronDown
          className={`size-3.5 shrink-0 text-ink-muted transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            open ? 'rotate-180 text-ink' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <ul
          id={listboxId}
          role="listbox"
          aria-label={ariaLabel}
          style={originStyle}
          className={`t-origin-menu absolute top-[calc(100%+6px)] z-50 min-w-[210px] w-full sm:w-max overflow-hidden rounded-[18px] border border-hairline bg-surface p-1.5 shadow-[0_18px_40px_rgba(15,23,42,0.16)] ${
            align === 'right' ? 'right-0' : 'left-0'
          }`}
        >
          {options.map((opt, idx) => {
            const isSelected = opt.value === value
            const staggerStyle = {
              '--stagger-i': Math.min(idx, 6),
            } as CSSProperties

            return (
              <li
                key={opt.value}
                role="option"
                aria-selected={isSelected}
                style={staggerStyle}
                className="t-stagger-item"
              >
                <button
                  type="button"
                  onClick={() => {
                    onChange(opt.value)
                    setOpen(false)
                  }}
                  className={`t-press flex min-h-11 w-full items-center justify-between gap-3 rounded-[12px] px-3 py-2 text-left text-xs font-semibold ${
                    isSelected
                      ? 'bg-canvas text-ink'
                      : 'text-ink-muted hover:bg-canvas/70 hover:text-ink'
                  }`}
                >
                  <span className="inline-flex items-center gap-2 min-w-0">
                    {opt.dotClass && (
                      <span
                        className={`size-2 shrink-0 rounded-full ${opt.dotClass}`}
                        aria-hidden="true"
                      />
                    )}
                    <span className="truncate">{opt.label}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 shrink-0 tabular-nums">
                    {opt.count !== undefined && (
                      <span className="rounded-full bg-surface border border-hairline px-2 py-0.5 text-[10px] font-bold text-ink-muted">
                        {opt.count}
                      </span>
                    )}
                    {isSelected && (
                      <Check
                        className="size-3.5 text-accent"
                        strokeWidth={2.5}
                        aria-hidden="true"
                      />
                    )}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
