export const ONBOARDING_STORAGE_KEY = 'ledgino_coachmark_seen_v1'

export interface TourStep {
  id: string
  route: string
  pageLabel: string
  selector: string
  title: string
  body: string
}

export interface TargetRect {
  top: number
  left: number
  width: number
  height: number
}

export interface CoachmarkLayout {
  cutTop: number
  cutLeft: number
  cutWidth: number
  cutHeight: number
  cardWidth: number
  cardTop: number
  cardLeft: number
  arrowSide: 'top' | 'bottom' | 'left'
  arrowOffset: number
}

export const TOUR_STEPS: readonly TourStep[] = [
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

export function findVisibleTarget(selector: string): HTMLElement | null {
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

export function markTourSeen(): void {
  try {
    localStorage.setItem(ONBOARDING_STORAGE_KEY, '1')
  } catch {
    // Ignore storage errors
  }
}

export function resetTourSeen(): void {
  try {
    localStorage.removeItem(ONBOARDING_STORAGE_KEY)
  } catch {
    // Ignore storage errors
  }
}

export function computeCoachmarkLayout(
  rect: TargetRect,
  vw: number,
  vh: number,
): CoachmarkLayout {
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
      Math.min(
        vh - estCardHeight - 16,
        cutTop + cutHeight / 2 - estCardHeight / 2,
      ),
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
    arrowOffset = Math.max(
      22,
      Math.min(cardWidth - 22, targetCenterX - cardLeft),
    )
  } else {
    arrowSide = 'bottom'
    cardTop = Math.max(14, cutTop - estCardHeight - 12)
    const targetCenterX = cutLeft + cutWidth / 2
    cardLeft = Math.max(
      12,
      Math.min(vw - cardWidth - 12, targetCenterX - cardWidth / 2),
    )
    arrowOffset = Math.max(
      22,
      Math.min(cardWidth - 22, targetCenterX - cardLeft),
    )
  }

  return {
    cutTop,
    cutLeft,
    cutWidth,
    cutHeight,
    cardWidth,
    cardTop,
    cardLeft,
    arrowSide,
    arrowOffset,
  }
}
