import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin'

gsap.registerPlugin(DrawSVGPlugin)

const LAUNCH_SEEN_KEY = 'ledgino_launch_seen_v1'

// Verbatim silhouette paths from public/favicon.svg (256x256 viewBox, translate(26 28) scale(0.79))
const CRADLE_CLIP_PATH =
  'M 55.17 127.29 L 103.25 175.38 A 35 35 0 0 0 152.75 175.38 L 205.07 123.05 A 15 15 0 0 1 226.29 144.26 L 173.96 196.59 A 65 65 0 0 1 82.04 196.59 L 33.95 148.51 A 15 15 0 0 1 55.17 127.29 Z'

const HOOK_CLIP_PATH =
  'M 176.79 104.67 L 141.44 69.31 A 19 19 0 0 0 114.56 69.31 L 99.01 84.87 A 19 19 0 0 0 99.01 111.74 L 108.91 121.64 A 19 19 0 0 0 135.78 121.64 L 142.85 114.56 A 15 15 0 0 1 164.06 135.78 L 156.99 142.85 A 49 49 0 0 1 87.69 142.85 L 77.80 132.95 A 49 49 0 0 1 77.80 63.65 L 93.35 48.10 A 49 49 0 0 1 162.65 48.10 L 198.00 83.45 A 15 15 0 0 1 176.79 104.67 Z'

// Exact ribbon centerlines derived from the 30px uniform-width arcs of public/favicon.svg
const CRADLE_CENTERLINE =
  'M 44.56 137.90 L 92.64 185.99 A 50 50 0 0 0 163.36 185.99 L 215.68 133.66'

const HOOK_CENTERLINE =
  'M 187.40 94.06 L 152.04 58.71 A 34 34 0 0 0 103.96 58.71 L 88.41 74.26 A 34 34 0 0 0 88.41 122.35 L 98.31 132.24 A 34 34 0 0 0 146.39 132.24 L 153.46 125.17'

function shouldPlayLaunchSplash(): boolean {
  if (typeof window === 'undefined') return false
  if (window.location.pathname === '/preview') return false
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return false
  }
  const params = new URLSearchParams(window.location.search)
  if (params.get('launch') === '1') return true
  try {
    return sessionStorage.getItem(LAUNCH_SEEN_KEY) !== '1'
  } catch {
    return true
  }
}

function markLaunchSeen(): void {
  try {
    sessionStorage.setItem(LAUNCH_SEEN_KEY, '1')
  } catch {
    // Ignore storage quota errors
  }
}

export function AppLaunchSplash() {
  const [visible, setVisible] = useState<boolean>(() => shouldPlayLaunchSplash())
  const overlayRef = useRef<HTMLDivElement | null>(null)
  const lockupRef = useRef<HTMLDivElement | null>(null)
  const markRef = useRef<HTMLDivElement | null>(null)
  const hookLeadRef = useRef<SVGPathElement | null>(null)
  const hookMainRef = useRef<SVGPathElement | null>(null)
  const cradleLeadRef = useRef<SVGPathElement | null>(null)
  const cradleMainRef = useRef<SVGPathElement | null>(null)
  const wordmarkRef = useRef<HTMLSpanElement | null>(null)
  const skipBtnRef = useRef<HTMLButtonElement | null>(null)
  const timelineRef = useRef<gsap.core.Timeline | null>(null)

  const finishSplash = useCallback(() => {
    markLaunchSeen()
    setVisible(false)
  }, [])

  const handleDismiss = useCallback(() => {
    timelineRef.current?.kill()
    const overlay = overlayRef.current
    if (!overlay) {
      finishSplash()
      return
    }
    gsap.to(overlay, {
      opacity: 0,
      duration: 0.3,
      ease: 'power2.inOut',
      onComplete: finishSplash,
    })
  }, [finishSplash])

  useEffect(() => {
    if (!visible) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleDismiss()
      }
    }
    window.addEventListener('keydown', onKeyDown)

    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [visible, handleDismiss])

  useLayoutEffect(() => {
    if (!visible) return
    const overlay = overlayRef.current
    const lockup = lockupRef.current
    const mark = markRef.current
    const hookLead = hookLeadRef.current
    const hookMain = hookMainRef.current
    const cradleLead = cradleLeadRef.current
    const cradleMain = cradleMainRef.current
    const wordmark = wordmarkRef.current
    const skipBtn = skipBtnRef.current

    if (
      !overlay ||
      !lockup ||
      !mark ||
      !hookLead ||
      !hookMain ||
      !cradleLead ||
      !cradleMain ||
      !wordmark
    ) {
      return
    }

    const ctx = gsap.context(() => {
      gsap.set(mark, { scale: 0.9, opacity: 0, force3D: true })
      gsap.set([hookLead, hookMain, cradleLead, cradleMain], {
        drawSVG: '0%',
      })
      gsap.set(wordmark, { yPercent: 108, opacity: 0, force3D: true })

      const tl = gsap.timeline({
        onComplete: finishSplash,
      })

      // 1. Calm mark entrance
      tl.to(mark, {
        scale: 1,
        opacity: 1,
        duration: 0.5,
        ease: 'power3.out',
      })
        // 2. Silky continuous ribbon draw with visible sky-blue leading nib
        .to(
          hookLead,
          { drawSVG: '100%', duration: 1.05, ease: 'power3.inOut' },
          0.18,
        )
        .to(
          hookMain,
          { drawSVG: '100%', duration: 1.05, ease: 'power3.inOut' },
          0.26,
        )
        .to(
          cradleLead,
          { drawSVG: '100%', duration: 0.94, ease: 'power3.inOut' },
          0.52,
        )
        .to(
          cradleMain,
          { drawSVG: '100%', duration: 0.94, ease: 'power3.inOut' },
          0.6,
        )
        // 3. Smooth wordmark rise + deliberate settled hold
        .to(
          wordmark,
          { yPercent: 0, opacity: 1, duration: 0.68, ease: 'power4.out' },
          1.16,
        )
        // 4. Parallax lockup soften + silky curtain lift
        .to(
          lockup,
          { y: -24, scale: 0.96, opacity: 0, duration: 0.52, ease: 'power3.inOut' },
          2.14,
        )
        .to(
          overlay,
          { yPercent: -100, duration: 0.78, ease: 'power4.inOut', force3D: true },
          2.22,
        )

      if (skipBtn) {
        tl.to(skipBtn, { opacity: 0, duration: 0.3, ease: 'power2.out' }, 2.05)
      }

      timelineRef.current = tl
    }, overlayRef)

    return () => {
      timelineRef.current = null
      ctx.revert()
    }
  }, [visible, finishSplash])

  if (!visible) return null

  return (
    <div
      ref={overlayRef}
      data-surface="dark"
      role="status"
      aria-label="Membuka Ledgino"
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-night text-on-night select-none will-change-transform"
    >
      <div ref={lockupRef} className="flex flex-col items-center gap-4 will-change-transform">
        <div ref={markRef} className="relative size-28 sm:size-32">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 256 256"
            width="128"
            height="128"
            role="img"
            aria-label="Logo Ledgino"
            className="block size-full"
          >
            <defs>
              <clipPath id="ledgino-launch-clip-hook">
                <path d={HOOK_CLIP_PATH} />
              </clipPath>
              <clipPath id="ledgino-launch-clip-cradle">
                <path d={CRADLE_CLIP_PATH} />
              </clipPath>
            </defs>

            <g transform="translate(26 28) scale(0.79)">
              {/* Subtle debossed channel guide on deep navy */}
              <path d={HOOK_CLIP_PATH} fill="#FFFFFF" fillOpacity="0.1" />
              <path d={CRADLE_CLIP_PATH} fill="#FFFFFF" fillOpacity="0.1" />

              {/* Upper interlocking hook: Sky Lit nib leading pure white fill */}
              <g clipPath="url(#ledgino-launch-clip-hook)">
                <path
                  ref={hookLeadRef}
                  d={HOOK_CENTERLINE}
                  fill="none"
                  stroke="#7DD3FC"
                  strokeWidth="36"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  ref={hookMainRef}
                  d={HOOK_CENTERLINE}
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth="36"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </g>

              {/* Lower cradle curve: Sky Lit nib leading pure white fill */}
              <g clipPath="url(#ledgino-launch-clip-cradle)">
                <path
                  ref={cradleLeadRef}
                  d={CRADLE_CENTERLINE}
                  fill="none"
                  stroke="#7DD3FC"
                  strokeWidth="36"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  ref={cradleMainRef}
                  d={CRADLE_CENTERLINE}
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth="36"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </g>
            </g>
          </svg>
        </div>

        <div className="overflow-hidden">
          <span
            ref={wordmarkRef}
            className="block font-display text-2xl sm:text-[1.85rem] font-bold tracking-[-0.035em] text-on-night"
          >
            Ledgino
          </span>
        </div>
      </div>

      <button
        ref={skipBtnRef}
        type="button"
        onClick={handleDismiss}
        className="fixed bottom-[calc(1.5rem+env(safe-area-inset-bottom,0px))] inline-flex min-h-11 items-center rounded-full px-4 text-xs font-semibold text-on-night-muted transition-colors hover:text-on-night"
      >
        Lewati
      </button>
    </div>
  )
}
