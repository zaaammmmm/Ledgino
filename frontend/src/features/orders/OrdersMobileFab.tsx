import { useEffect } from 'react'
import type { CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import { ArrowRight, Plus, Send } from 'lucide-react'
import { Link } from 'react-router-dom'

interface OrdersMobileFabProps {
  hidden: boolean
  isOpen: boolean
  pendingCount: number
  onToggle: () => void
  onClose: () => void
  onOpenSimulator: () => void
}

export function OrdersMobileFab({
  hidden,
  isOpen,
  pendingCount,
  onToggle,
  onClose,
  onOpenSimulator,
}: OrdersMobileFabProps) {
  useEffect(() => {
    if (!isOpen) return
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isOpen, onClose])

  if (hidden || typeof document === 'undefined') return null

  return createPortal(
    <>
      {isOpen && (
        <div
          aria-hidden="true"
          onClick={onClose}
          className="t-modal-backdrop fixed inset-0 z-30 bg-ink/20 backdrop-blur-[1px] lg:hidden"
        />
      )}

      <div
        aria-label="Menu Cepat Pesanan"
        className="fixed right-4 bottom-[calc(5.25rem+env(safe-area-inset-bottom,0px))] z-40 flex flex-col items-end gap-2 lg:hidden"
      >
        {isOpen && (
          <div
            style={{ '--t-origin': 'bottom right' } as CSSProperties}
            className="t-origin-menu flex flex-col items-end gap-2 pb-1"
          >
            <Link
              to="/persetujuan"
              onClick={onClose}
              style={{ '--stagger-i': 0 } as CSSProperties}
              className="t-stagger-item t-press inline-flex min-h-12 items-center gap-2 rounded-full border border-risk-border bg-surface px-4 text-xs font-bold text-risk shadow-[0_12px_28px_rgba(15,23,42,0.18)] no-underline whitespace-nowrap"
            >
              <span>
                {pendingCount > 0
                  ? `Perlu Putusan (${pendingCount})`
                  : 'Meja Putusan'}
              </span>
              <ArrowRight
                className="size-3.5 shrink-0"
                strokeWidth={2.1}
                aria-hidden="true"
              />
            </Link>

            <button
              type="button"
              onClick={() => {
                onClose()
                onOpenSimulator()
              }}
              style={{ '--stagger-i': 1 } as CSSProperties}
              className="t-stagger-item t-press inline-flex min-h-12 items-center gap-2 rounded-full border border-hairline bg-surface px-4 text-xs font-bold text-ink shadow-[0_12px_28px_rgba(15,23,42,0.18)] whitespace-nowrap"
            >
              <Send
                className="size-3.5 shrink-0 text-accent"
                strokeWidth={2.1}
                aria-hidden="true"
              />
              <span>Tambah Pesan Uji</span>
            </button>
          </div>
        )}

        <button
          type="button"
          aria-label={
            isOpen ? 'Tutup menu cepat' : 'Buka menu cepat pesanan'
          }
          aria-expanded={isOpen}
          onClick={onToggle}
          className={`t-press relative inline-flex size-14 items-center justify-center rounded-full text-white shadow-[0_14px_32px_rgba(15,23,42,0.34)] ${
            isOpen ? 'bg-accent' : 'bg-ink hover:bg-ink-hover'
          }`}
        >
          <Plus
            className={`size-6 transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              isOpen ? 'rotate-45' : 'rotate-0'
            }`}
            strokeWidth={2.3}
            aria-hidden="true"
          />
          {!isOpen && pendingCount > 0 && (
            <span className="absolute -top-1 -right-1 flex min-w-5 items-center justify-center rounded-full bg-risk px-1.5 text-[10px] font-bold leading-5 text-white ring-2 ring-canvas tabular-nums">
              {pendingCount > 9 ? '9+' : pendingCount}
            </span>
          )}
        </button>
      </div>
    </>,
    document.body,
  )
}
