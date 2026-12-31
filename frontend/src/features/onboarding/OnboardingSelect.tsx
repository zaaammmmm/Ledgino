import { useEffect, useId, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { Check, ChevronDown } from 'lucide-react'

export interface SelectOption {
  readonly value: string
  readonly label: string
}

interface OnboardingSelectProps {
  id: string
  label: string
  value: string
  options: readonly SelectOption[]
  onChange: (value: string) => void
}

export function OnboardingSelect({
  id,
  label,
  value,
  options,
  onChange,
}: OnboardingSelectProps) {
  const [isOpen, setIsOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const listboxId = useId()
  const activeOption = options.find((opt) => opt.value === value) ?? options[0]

  useEffect(() => {
    if (!isOpen) return

    function handlePointerDown(e: MouseEvent) {
      if (!rootRef.current?.contains(e.target as Node)) {
        setIsOpen(false)
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setIsOpen(false)
    }

    document.addEventListener('mousedown', handlePointerDown)
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen])

  return (
    <div ref={rootRef} className="space-y-1">
      <label
        htmlFor={id}
        className="block text-[11px] font-semibold text-ink-muted"
      >
        {label}
      </label>

      <div className="relative">
        <button
          id={id}
          type="button"
          aria-haspopup="listbox"
          aria-expanded={isOpen}
          aria-controls={listboxId}
          onClick={() => setIsOpen((prev) => !prev)}
          className={`flex h-11 w-full items-center justify-between gap-1.5 rounded-[14px] border bg-surface pl-3 pr-2.5 text-left text-xs sm:text-sm font-medium text-ink transition-colors focus:border-accent focus:outline-none ${
            isOpen ? 'border-accent' : 'border-input-border hover:border-ink/40'
          }`}
        >
          <span className="truncate">{activeOption?.label}</span>
          <ChevronDown
            className={`size-3.5 shrink-0 text-ink-muted transition-transform duration-200 ${
              isOpen ? 'rotate-180 text-ink' : ''
            }`}
            strokeWidth={2}
            aria-hidden="true"
          />
        </button>

        {isOpen && (
          <ul
            id={listboxId}
            role="listbox"
            aria-label={label}
            style={{ '--t-origin': 'top center' } as CSSProperties}
            className="t-origin-menu absolute left-0 top-[calc(100%+6px)] z-30 min-w-full w-max max-h-52 overflow-y-auto rounded-[14px] border border-hairline bg-surface p-1 shadow-[0_14px_30px_rgba(15,23,42,0.12)]"
          >
            {options.map((opt) => {
              const isSelected = opt.value === value
              return (
                <li key={opt.value} role="option" aria-selected={isSelected}>
                  <button
                    type="button"
                    onClick={() => {
                      onChange(opt.value)
                      setIsOpen(false)
                    }}
                    className={`flex min-h-9 w-full items-center justify-between gap-2 rounded-[10px] px-2.5 text-left text-xs sm:text-sm transition-colors ${
                      isSelected
                        ? 'bg-ink font-semibold text-white'
                        : 'font-medium text-ink hover:bg-canvas'
                    }`}
                  >
                    <span className="truncate">{opt.label}</span>
                    {isSelected && (
                      <Check
                        className="size-3.5 shrink-0"
                        strokeWidth={2.5}
                        aria-hidden="true"
                      />
                    )}
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </div>
  )
}
