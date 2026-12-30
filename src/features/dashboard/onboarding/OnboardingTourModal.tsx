import { useCallback, useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { ArrowLeft, ArrowRight, X } from 'lucide-react'

const STORAGE_KEY = 'ledgino_coachmark_seen_v1'

interface TourStep {
  id: string
  route: string
  pageLabel: string
  selector: string
  title: string
  body: string
}

const TOUR_STEPS: readonly TourStep[] = [
  {
    id: 'hero',
    route: '/dashboard',
    pageLabel: 'Beranda',
    selector: '[data-tour="hero-quota"]',
    title: 'Ringkasan Dapur Hari Ini',
    body: 'Pantau sisa stok kosong dan uang e-wallet masuk di sini begitu membuka aplikasi.',
  },
  {
    id: 'quota',
    route: '/dashboard',
    pageLabel: 'Beranda',
    selector: '[data-tour="quota-board"]',
    title: 'Kapasitas Loyang & Kas',
    body: 'Pilih jadwal masak untuk melihat porsi dipesan, tersisa, dan selisihnya.',
  },
  {
    id: 'console',
    route: '/dashboard',
    pageLabel: 'Beranda',
    selector: '[data-tour="check-console"]',
    title: 'Cocokkan Struk & Putusan',
    body: 'Periksa bukti transfer ke mutasi e-wallet, lalu putuskan pesanan prioritas dari sini.',
  },
  {
    id: 'orders-chart',
    route: '/pesanan',
    pageLabel: 'Pesanan',
    selector: '[data-tour="orders-analytics"]',
    title: 'Grafik Pesanan Harian',
    body: 'Klik batang hari atau pilih tanggal untuk melihat rincian pesanan dan nilai uang hari itu.',
  },
  {
    id: 'orders-list',
    route: '/pesanan',
    pageLabel: 'Pesanan',
    selector: '[data-tour="orders-inbox"]',
    title: 'Riwayat Pesan & Struk',
    body: 'Pesanan bermasalah tampil paling atas agar Anda bisa langsung memeriksa foto bukti transfernya.',
  },
  {
    id: 'stock-calendar',
    route: '/stok',
    pageLabel: 'Stok & E-Wallet',
    selector: '[data-tour="stock-calendar"]',
    title: 'Jadwal Stok & Tambah Stok',
    body: 'Pilih tanggal untuk melihat papan stok harian, atau tekan tombol Tambah Stok (+) untuk input stok baru.',
  },
  {
    id: 'ewallet-ledger',
    route: '/stok',
    pageLabel: 'Stok & E-Wallet',
    selector: '[data-tour="ewallet-ledger"]',
    title: 'Buku Mutasi E-Wallet',
    body: 'Pantau mutasi GoPay, ShopeePay, DANA, dan OVO yang sudah terpakai maupun tertahan.',
  },
  {
    id: 'approvals-queue',
    route: '/persetujuan',
    pageLabel: 'Perlu Dicek',
    selector: '[data-tour="approvals-queue"], [data-tour="approvals-header"]',
    title: 'Meja Putusan Pesanan',
    body: 'Bandingkan foto struk dengan mutasi e-wallet; kuota stok tidak dipotong sebelum Anda setujui.',
  },
  {
    id: 'reports-summary',
    route: '/laporan',
    pageLabel: 'Laporan',
    selector: '[data-tour="reports-summary"]',
    title: 'Rekap Dapur & Bukti PDF',
    body: 'Ketuk kartu berwarna untuk membuka tiket masak, pesan terkirim, atau unduh bukti PDF.',
  },
  {
    id: 'profile-card',
    route: '/profil',
    pageLabel: 'Profil Usaha',
    selector: '[data-tour="profile-card"]',
    title: 'Data Usaha & E-Wallet',
    body: 'Cek identitas UMKM dan ketuk ikon pensil di kanan kapan saja bila ingin mengubah data usaha.',
  },
  {
    id: 'nav',
    route: '/profil',
    pageLabel: 'Navigasi',
    selector: '[data-tour="nav-dock"]',
    title: 'Pindah Menu Satu Ketuk',
    body: 'Gunakan bilah menu ini kapan saja untuk berpindah antara Beranda, Pesanan, Stok, Cek, Rekap, dan Profil.',
  },
]

interface TargetRect {
  top: number
  left: number
  width: number
  height: number
}

function findVisibleTarget(selector: string): HTMLElement | null {
  const nodes = document.querySelectorAll<HTMLElement>(selector)
  for (const el of nodes) {
    const rect = el.getBoundingClientRect()
    const style = window.getComputedStyle(el)
    if (
      style.display !== 'none' &&
      style.visibility !== 'hidden' &&
      rect.width > 0 &&
      rect.height > 0
    ) {
      return el
    }
  }
  return null
}

function markTourSeen(): void {
  try {
    localStorage.setItem(STORAGE_KEY, '1')
  } catch {
    // Ignore storage errors
  }
}

interface OnboardingTourModalProps {
  open: boolean
  currentPath: string
  onNavigate: (route: string) => void
  onClose: () => void
}

/**
 * Static First-Login Cross-Page Coachmark Tour:
 * Guides first-time users from Dashboard through Pesanan, Stok, Perlu Dicek,
 * Laporan, and Profil with zero animation drift on the spotlight box.
 */
export function OnboardingTourModal({
  open,
  currentPath,
  onNavigate,
  onClose,
}: OnboardingTourModalProps) {
  const [step, setStep] = useState(0)
  const [rect, setRect] = useState<TargetRect | null>(null)

  const handleFinish = useCallback(
    (returnToDashboard: boolean) => {
      markTourSeen()
      setStep(0)
      setRect(null)
      onClose()
      if (returnToDashboard && currentPath !== '/dashboard') {
        onNavigate('/dashboard')
      }
    },
    [currentPath, onClose, onNavigate],
  )

  const currentStep = TOUR_STEPS[step] ?? TOUR_STEPS[0]

  // Navigate automatically when current step lives on another route
  useEffect(() => {
    if (!open) return
    if (currentStep.route !== currentPath) {
      onNavigate(currentStep.route)
    }
  }, [open, currentStep.route, currentPath, onNavigate])

  const measureCurrentTarget = useCallback(
    (shouldScroll: boolean) => {
      if (!open || currentStep.route !== currentPath) return

      const el = findVisibleTarget(currentStep.selector)
      if (!el) {
        setRect(null)
        return
      }

      if (shouldScroll) {
        const isFixed = window.getComputedStyle(el).position === 'fixed'
        if (!isFixed) {
          el.scrollIntoView({ behavior: 'auto', block: 'center' })
        }
      }

      const r = el.getBoundingClientRect()
      setRect({
        top: r.top,
        left: r.left,
        width: r.width,
        height: r.height,
      })
    },
    [open, currentPath, currentStep.route, currentStep.selector],
  )

  useEffect(() => {
    if (!open || currentStep.route !== currentPath) return

    const frame = window.requestAnimationFrame(() =>
      measureCurrentTarget(true),
    )
    // Static settle retries after route switch so spotlight never misses newly mounted page targets
    const settleA = window.setTimeout(() => measureCurrentTarget(true), 140)
    const settleB = window.setTimeout(() => measureCurrentTarget(true), 360)

    const onViewportChange = () => measureCurrentTarget(false)
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleFinish(false)
      } else if (e.key === 'ArrowRight') {
        setStep((s) => Math.min(TOUR_STEPS.length - 1, s + 1))
      } else if (e.key === 'ArrowLeft') {
        setStep((s) => Math.max(0, s - 1))
      }
    }

    window.addEventListener('resize', onViewportChange, { passive: true })
    window.addEventListener('scroll', onViewportChange, { passive: true })
    window.addEventListener('keydown', onKeyDown)

    return () => {
      window.cancelAnimationFrame(frame)
      window.clearTimeout(settleA)
      window.clearTimeout(settleB)
      window.removeEventListener('resize', onViewportChange)
      window.removeEventListener('scroll', onViewportChange)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [open, currentPath, currentStep.route, measureCurrentTarget, handleFinish])

  if (
    !open ||
    typeof document === 'undefined' ||
    currentStep.route !== currentPath ||
    !rect
  ) {
    return null
  }

  const isLast = step === TOUR_STEPS.length - 1

  const vw = window.innerWidth
  const vh = window.innerHeight
  const pad = 6
  const cutTop = Math.max(4, rect.top - pad)
  const cutLeft = Math.max(4, rect.left - pad)
  const cutWidth = Math.min(vw - 8, rect.width + pad * 2)
  const cutHeight = Math.min(vh - 8, rect.height + pad * 2)

  const cardWidth = Math.min(320, vw - 24)
  const estCardHeight = 178
  const spaceBelow = vh - (cutTop + cutHeight)
  const spaceAbove = cutTop
  const isLeftRail = cutLeft < 90 && cutWidth < 110 && cutHeight > 220

  let cardTop: number
  let cardLeft: number
  let arrowSide: 'top' | 'bottom' | 'left'
  let arrowOffset: number

  if (isLeftRail) {
    arrowSide = 'left'
    cardLeft = Math.min(vw - cardWidth - 12, cutLeft + cutWidth + 14)
    cardTop = Math.max(
      16,
      Math.min(vh - estCardHeight - 16, cutTop + cutHeight / 2 - estCardHeight / 2),
    )
    arrowOffset = Math.max(
      24,
      Math.min(estCardHeight - 24, cutTop + cutHeight / 2 - cardTop),
    )
  } else if (spaceBelow >= estCardHeight + 16 || spaceBelow >= spaceAbove) {
    arrowSide = 'top'
    cardTop = Math.min(vh - estCardHeight - 14, cutTop + cutHeight + 12)
    const targetCenterX = cutLeft + cutWidth / 2
    cardLeft = Math.max(
      12,
      Math.min(vw - cardWidth - 12, targetCenterX - cardWidth / 2),
    )
    arrowOffset = Math.max(22, Math.min(cardWidth - 22, targetCenterX - cardLeft))
  } else {
    arrowSide = 'bottom'
    cardTop = Math.max(14, cutTop - estCardHeight - 12)
    const targetCenterX = cutLeft + cutWidth / 2
    cardLeft = Math.max(
      12,
      Math.min(vw - cardWidth - 12, targetCenterX - cardWidth / 2),
    )
    arrowOffset = Math.max(22, Math.min(cardWidth - 22, targetCenterX - cardLeft))
  }

  return createPortal(
    <div className="fixed inset-0 z-[9990] pointer-events-auto">
      <div
        aria-hidden="true"
        onClick={() => handleFinish(false)}
        className="fixed inset-0 bg-transparent"
      />

      {/* Static Spotlight Cutout Ring (Zero animation so target box never drifts or misses) */}
      <div
        aria-hidden="true"
        style={{
          top: `${cutTop}px`,
          left: `${cutLeft}px`,
          width: `${cutWidth}px`,
          height: `${cutHeight}px`,
          boxShadow: '0 0 0 9999px rgba(15, 23, 42, 0.56)',
        }}
        className="pointer-events-none fixed rounded-[22px] ring-2 ring-white/90"
      />

      {/* Static Pointing Coachmark Popover */}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="coachmark-title"
        style={{
          top: `${cardTop}px`,
          left: `${cardLeft}px`,
          width: `${cardWidth}px`,
        }}
        className="fixed z-[9992] rounded-[18px] border border-hairline bg-surface p-4 text-left shadow-[0_20px_50px_rgba(15,23,42,0.3)] space-y-3"
      >
        {arrowSide === 'top' && (
          <span
            aria-hidden="true"
            style={{ left: `${arrowOffset - 7}px` }}
            className="absolute -top-[7px] size-3.5 rotate-45 border-l border-t border-hairline bg-surface"
          />
        )}
        {arrowSide === 'bottom' && (
          <span
            aria-hidden="true"
            style={{ left: `${arrowOffset - 7}px` }}
            className="absolute -bottom-[7px] size-3.5 rotate-45 border-r border-b border-hairline bg-surface"
          />
        )}
        {arrowSide === 'left' && (
          <span
            aria-hidden="true"
            style={{ top: `${arrowOffset - 7}px` }}
            className="absolute -left-[7px] size-3.5 rotate-45 border-l border-b border-hairline bg-surface"
          />
        )}

        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <span className="inline-flex items-center rounded-full bg-accent-soft px-2.5 py-0.5 text-[11px] font-bold text-accent tabular-nums">
              {step + 1} / {TOUR_STEPS.length}
            </span>
            <span className="rounded-full border border-hairline bg-canvas px-2 py-0.5 text-[10px] font-semibold text-ink-muted">
              {currentStep.pageLabel}
            </span>
          </div>
          <button
            type="button"
            aria-label="Tutup panduan"
            onClick={() => handleFinish(false)}
            className="t-press inline-flex size-8 items-center justify-center rounded-full text-ink-muted hover:bg-canvas hover:text-ink"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-1">
          <h2
            id="coachmark-title"
            className="text-sm sm:text-base font-bold leading-snug text-ink"
          >
            {currentStep.title}
          </h2>
          <p className="text-xs sm:text-sm font-medium leading-relaxed text-ink-muted">
            {currentStep.body}
          </p>
        </div>

        <div className="flex items-center justify-between gap-2 pt-1">
          {step > 0 ? (
            <button
              type="button"
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              className="t-press inline-flex min-h-10 items-center gap-1 rounded-full border border-hairline bg-surface px-3.5 text-xs font-semibold text-ink hover:border-ink/40"
            >
              <ArrowLeft className="size-3.5" aria-hidden="true" />
              <span>Kembali</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleFinish(false)}
              className="t-press inline-flex min-h-10 items-center rounded-full px-2.5 text-xs font-semibold text-ink-muted hover:text-ink"
            >
              Lewati
            </button>
          )}

          {isLast ? (
            <button
              type="button"
              onClick={() => handleFinish(true)}
              className="t-press inline-flex min-h-10 items-center gap-1.5 rounded-full bg-ink px-4 text-xs font-semibold text-white hover:bg-ink-hover"
            >
              <span>Mulai Pakai</span>
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() =>
                setStep((s) => Math.min(TOUR_STEPS.length - 1, s + 1))
              }
              className="t-press inline-flex min-h-10 items-center gap-1.5 rounded-full bg-ink px-4 text-xs font-semibold text-white hover:bg-ink-hover"
            >
              <span>Lanjut</span>
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body,
  )
}
