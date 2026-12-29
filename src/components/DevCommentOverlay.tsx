import { useEffect, useRef, useState } from 'react'
import { Check, Copy, MessageSquarePlus, Trash2, X } from 'lucide-react'

interface CommentPin {
  id: string
  route: string
  x: number
  y: number
  section: string
  elementDesc: string
  text: string
}

const STORAGE_KEY = 'ledgino_dev_comments_v1'

function describeElement(el: HTMLElement): { section: string; elementDesc: string } {
  const sectionEl = el.closest(
    'section[aria-label], aside[aria-label], header, nav[aria-label], main',
  ) as HTMLElement | null
  const section =
    sectionEl?.getAttribute('aria-label') ||
    sectionEl?.tagName.toLowerCase() ||
    'halaman'

  const tag = el.tagName.toLowerCase()
  const aria = el.getAttribute('aria-label')
  const rawText = (el.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 48)
  const elementDesc = aria
    ? `<${tag} aria-label="${aria}">`
    : rawText
      ? `<${tag}> "${rawText}"`
      : `<${tag}>`

  return { section, elementDesc }
}

function loadPins(): CommentPin[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? (parsed as CommentPin[]) : []
  } catch {
    return []
  }
}

export function DevCommentOverlay() {
  const [active, setActive] = useState(false)
  const [pins, setPins] = useState<CommentPin[]>(() => loadPins())
  const [draftPin, setDraftPin] = useState<Omit<CommentPin, 'id' | 'text'> | null>(
    null,
  )
  const [draftText, setDraftText] = useState('')
  const [openPinId, setOpenPinId] = useState<string | null>(null)
  const [hoverRect, setHoverRect] = useState<{
    top: number
    left: number
    width: number
    height: number
    label: string
  } | null>(null)
  const [copied, setCopied] = useState(false)

  const overlayRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(pins))
    } catch {
      // Ignore storage quota errors in dev
    }
  }, [pins])

  useEffect(() => {
    if (draftPin) {
      queueMicrotask(() => textareaRef.current?.focus())
    }
  }, [draftPin])

  useEffect(() => {
    if (!active) return

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (draftPin) {
          setDraftPin(null)
          setDraftText('')
        } else {
          setActive(false)
          setHoverRect(null)
        }
      }
    }

    const onMouseMove = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null
      if (!target || overlayRef.current?.contains(target)) {
        setHoverRect(null)
        return
      }
      const rect = target.getBoundingClientRect()
      const { section, elementDesc } = describeElement(target)
      setHoverRect({
        top: rect.top,
        left: rect.left,
        width: rect.width,
        height: rect.height,
        label: `${section} · ${elementDesc}`,
      })
    }

    const onClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null
      if (!target || overlayRef.current?.contains(target)) return

      e.preventDefault()
      e.stopPropagation()

      const { section, elementDesc } = describeElement(target)
      setOpenPinId(null)
      setDraftText('')
      setDraftPin({
        route: window.location.pathname,
        x: Math.round(e.pageX),
        y: Math.round(e.pageY),
        section,
        elementDesc,
      })
      setHoverRect(null)
    }

    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('mousemove', onMouseMove, true)
    document.addEventListener('click', onClick, true)
    document.body.style.cursor = 'crosshair'

    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('mousemove', onMouseMove, true)
      document.removeEventListener('click', onClick, true)
      document.body.style.cursor = ''
    }
  }, [active, draftPin])

  function handleSaveDraft() {
    if (!draftPin || !draftText.trim()) return
    const next: CommentPin = {
      ...draftPin,
      id: `pin-${Date.now()}`,
      text: draftText.trim(),
    }
    setPins((prev) => [...prev, next])
    setDraftPin(null)
    setDraftText('')
  }

  function handleDeletePin(id: string) {
    setPins((prev) => prev.filter((p) => p.id !== id))
    if (openPinId === id) setOpenPinId(null)
  }

  async function handleCopyAll() {
    if (pins.length === 0) return
    const lines = [
      'Berikut komentar perubahan UI yang saya tandai:',
      ...pins.map(
        (p, idx) =>
          `${idx + 1}. [${p.route} | ${p.section} | ${p.elementDesc}]: ${p.text}`,
      ),
    ]
    await navigator.clipboard.writeText(lines.join('\n'))
    setCopied(true)
    window.setTimeout(() => setCopied(false), 2000)
  }

  const currentRoutePins = pins.filter(
    (p) => p.route === window.location.pathname,
  )

  return (
    <div ref={overlayRef} data-dev-comment-overlay="true">
      {/* Hover Highlight Box */}
      {active && hoverRect && !draftPin && (
        <div
          className="pointer-events-none fixed z-[9990] rounded-[6px] border-2 border-accent bg-accent/10 transition-all duration-75"
          style={{
            top: hoverRect.top,
            left: hoverRect.left,
            width: hoverRect.width,
            height: hoverRect.height,
          }}
        >
          <span className="absolute -top-7 left-0 max-w-xs truncate rounded-full bg-night px-2.5 py-1 text-[11px] font-semibold text-white shadow">
            {hoverRect.label}
          </span>
        </div>
      )}

      {/* Existing Pins on Current Route */}
      {currentRoutePins.map((pin, idx) => {
        const isOpen = openPinId === pin.id
        return (
          <div
            key={pin.id}
            style={{ top: pin.y, left: pin.x }}
            className="absolute z-[9992] -translate-x-1/2 -translate-y-1/2"
          >
            <button
              type="button"
              onClick={() => setOpenPinId(isOpen ? null : pin.id)}
              aria-label={`Komentar nomor ${idx + 1}`}
              className="flex size-8 items-center justify-center rounded-full border-2 border-white bg-accent text-xs font-bold text-white shadow-lg transition-transform hover:scale-110"
            >
              {idx + 1}
            </button>

            {isOpen && (
              <div className="mt-2 w-72 rounded-[16px] border border-hairline bg-surface p-3.5 text-left shadow-[0_20px_50px_rgba(15,23,42,0.22)]">
                <div className="flex items-start justify-between gap-2 border-b border-hairline pb-2">
                  <div className="min-w-0">
                    <p className="truncate text-[11px] font-semibold uppercase tracking-[0.06em] text-accent">
                      {pin.section}
                    </p>
                    <p className="truncate text-[11px] text-ink-muted">
                      {pin.elementDesc}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeletePin(pin.id)}
                    aria-label="Hapus komentar"
                    className="rounded-full p-1 text-ink-muted hover:bg-risk-bg hover:text-risk"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
                <p className="mt-2 text-sm text-ink whitespace-pre-wrap">
                  {pin.text}
                </p>
              </div>
            )}
          </div>
        )
      })}

      {/* Draft Comment Box */}
      {draftPin && (
        <div
          style={{
            top: draftPin.y,
            left: Math.min(draftPin.x, window.innerWidth - 310),
          }}
          className="absolute z-[9995] mt-2 w-72 rounded-[16px] border border-ink/20 bg-surface p-3.5 shadow-[0_20px_50px_rgba(15,23,42,0.25)]"
        >
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="truncate text-[11px] font-semibold uppercase tracking-[0.06em] text-accent">
              {draftPin.section}
            </span>
            <button
              type="button"
              onClick={() => {
                setDraftPin(null)
                setDraftText('')
              }}
              aria-label="Batal"
              className="rounded-full p-1 text-ink-muted hover:text-ink"
            >
              <X className="size-3.5" />
            </button>
          </div>
          <p className="mb-2 truncate text-[11px] text-ink-muted">
            {draftPin.elementDesc}
          </p>
          <textarea
            ref={textareaRef}
            rows={3}
            value={draftText}
            onChange={(e) => setDraftText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                handleSaveDraft()
              }
            }}
            placeholder="Tulis bagian ini mau diubah jadi seperti apa..."
            className="w-full resize-none rounded-[10px] border border-hairline bg-canvas p-2.5 text-sm text-ink placeholder:text-ink-muted focus:border-ink focus:outline-none"
          />
          <div className="mt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setDraftPin(null)
                setDraftText('')
              }}
              className="rounded-full px-3 py-1.5 text-xs font-semibold text-ink-muted hover:text-ink"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={!draftText.trim()}
              onClick={handleSaveDraft}
              className="rounded-full bg-ink px-4 py-1.5 text-xs font-semibold text-white hover:bg-ink-hover disabled:opacity-40"
            >
              Simpan
            </button>
          </div>
        </div>
      )}

      {/* Floating Control Toolbar (Top-Right below header on mobile/tablet so bottom navbar is 100% clear; Bottom-Right on desktop) */}
      <div
        data-surface="dark"
        className="fixed top-[calc(4.25rem+env(safe-area-inset-top,0px))] right-3 z-[9999] flex items-center gap-1.5 rounded-full border border-white/15 bg-night/95 p-1 text-white backdrop-blur-md shadow-[0_12px_28px_rgba(15,23,42,0.24)] lg:top-auto lg:bottom-5 lg:right-5 lg:gap-2 lg:p-1.5"
      >
        <button
          type="button"
          onClick={() => {
            setActive((prev) => !prev)
            setDraftPin(null)
            setHoverRect(null)
          }}
          className={`t-press inline-flex min-h-10 items-center gap-2 rounded-full px-3.5 sm:px-4 py-2 text-xs font-semibold ${
            active
              ? 'bg-accent text-white'
              : 'bg-white/10 text-white hover:bg-white/20'
          }`}
        >
          <MessageSquarePlus className="size-4 shrink-0" strokeWidth={1.8} />
          <span className="sm:hidden">{active ? 'Aktif' : 'Komen'}</span>
          <span className="hidden sm:inline">
            {active ? 'Mode Komen Aktif (Klik Layar)' : 'Mode Komen'}
          </span>
        </button>

        {pins.length > 0 && (
          <>
            <button
              type="button"
              onClick={() => void handleCopyAll()}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-xs font-semibold text-ink hover:bg-canvas"
            >
              {copied ? (
                <>
                  <Check className="size-3.5 text-safe" />
                  <span>Tersalin!</span>
                </>
              ) : (
                <>
                  <Copy className="size-3.5" />
                  <span>Salin ({pins.length})</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setPins([])
                setOpenPinId(null)
              }}
              aria-label="Hapus semua komentar"
              title="Hapus semua komentar"
              className="inline-flex size-10 items-center justify-center rounded-full text-white/70 hover:bg-white/10 hover:text-white"
            >
              <Trash2 className="size-4" />
            </button>
          </>
        )}
      </div>
    </div>
  )
}
