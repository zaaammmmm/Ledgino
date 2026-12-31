import { useEffect } from 'react'
import { ArrowLeft } from 'lucide-react'
import { Link } from 'react-router-dom'
import { BrandMark } from '@/components/BrandMark'

const TERMS_SECTIONS: ReadonlyArray<{
  number: string
  title: string
  paragraphs: ReadonlyArray<string>
}> = [
  {
    number: '01',
    title: 'Ruang Lingkup Layanan',
    paragraphs: [
      'Ledgino adalah aplikasi buku kas dan asisten verifikasi pesanan untuk pelaku UMKM yang membantu membaca bukti transfer, mencocokkan catatan mutasi e-wallet, serta memantau ketersediaan stok harian.',
      'Dengan mendaftar dan menggunakan Ledgino, Anda menyatakan memahami dan menyetujui seluruh ketentuan yang tercantum di halaman ini.',
    ],
  },
  {
    number: '02',
    title: 'Akun & Keamanan Akses',
    paragraphs: [
      'Anda bertanggung jawab menjaga kerahasiaan email, kata sandi, dan perangkat yang digunakan untuk masuk ke akun usaha Anda.',
      'Segera ubah kata sandi atau keluar dari sesi aktif melalui halaman Profil apabila Anda mencurigai adanya akses tanpa izin.',
    ],
  },
  {
    number: '03',
    title: 'Verifikasi Pembayaran & Kendali Akhir Pemilik',
    paragraphs: [
      'Asisten otomatis Ledgino hanya menyiapkan pemeriksaan awal dan rekomendasi status pesanan (cocok, menunggu, atau ditahan).',
      'Keputusan akhir untuk menyetujui pesanan, menahan struk bermasalah, atau memotong kuota stok sepenuhnya berada di tangan pemilik usaha melalui Meja Putusan.',
    ],
  },
  {
    number: '04',
    title: 'Data Usaha, Pelanggan & Mutasi E-Wallet',
    paragraphs: [
      'Informasi usaha (nama UMKM, kategori, nomor WhatsApp, dan nomor e-wallet) serta catatan pesanan hanya digunakan untuk menjalankan pencocokan transaksi dan rekap operasional usaha Anda.',
      'Anda menjamin bahwa data pelanggan dan bukti transfer yang diproses di dalam sistem diperoleh secara sah dari transaksi usaha Anda sendiri.',
    ],
  },
  {
    number: '05',
    title: 'Batasan Tanggung Jawab',
    paragraphs: [
      'Ledgino berperan sebagai alat bantu pencatatan dan pencocokan data. Ledgino bukan lembaga keuangan, bank, atau penyelenggara dompet digital, dan tidak menyimpan maupun memindahkan dana milik pengguna.',
      'Pemilik usaha tetap disarankan memastikan mutasi masuk pada aplikasi e-wallet resmi sebelum melepas pesanan bernilai tinggi atau berstatus ditahan.',
    ],
  },
  {
    number: '06',
    title: 'Perubahan Ketentuan',
    paragraphs: [
      'Ketentuan ini dapat diperbarui sewaktu-waktu seiring pengembangan fitur dan integrasi layanan. Tanggal pembaruan terbaru selalu dicantumkan di bagian atas halaman ini.',
    ],
  },
]

export function TermsPage() {
  useEffect(() => {
    document.title = 'Syarat & Ketentuan | Ledgino'
    window.scrollTo({ top: 0, behavior: 'auto' })
    return () => {
      document.title = 'Ledgino'
    }
  }, [])

  return (
    <div className="landing-font-unified min-h-dvh bg-canvas text-ink">
      <header className="sticky top-0 z-20 border-b border-hairline bg-canvas/92 backdrop-blur-md pt-[env(safe-area-inset-top,0px)]">
        <div className="mx-auto flex w-full max-w-3xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link
            to="/login?mode=daftar"
            className="t-press inline-flex min-h-11 items-center gap-2 rounded-full border border-hairline bg-surface px-4 text-xs font-semibold text-ink-muted no-underline hover:border-ink/30 hover:text-ink"
          >
            <ArrowLeft className="size-3.5" strokeWidth={2} aria-hidden="true" />
            <span>Kembali ke Daftar</span>
          </Link>

          <Link
            to="/"
            aria-label="Ledgino — Beranda"
            className="inline-flex min-h-11 items-center no-underline"
          >
            <BrandMark tone="light" size="sm" />
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl px-4 py-8 pb-[calc(3rem+env(safe-area-inset-bottom,0px))] sm:px-6 sm:py-12">
        <article className="rounded-[24px] border border-hairline bg-surface p-6 sm:p-10 space-y-8 text-left">
          <header className="space-y-2 border-b border-hairline pb-6">
            <p className="font-mono text-xs font-medium tracking-[0.04em] text-accent">
              Diperbarui 30 Desember 2026
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold leading-tight tracking-[-0.03em] text-ink">
              Syarat &amp; Ketentuan Layanan
            </h1>
            <p className="text-sm leading-relaxed text-ink-muted">
              Aturan penggunaan layanan Ledgino bagi pemilik usaha UMKM.
            </p>
          </header>

          <ol className="space-y-6">
            {TERMS_SECTIONS.map((sec) => (
              <li
                key={sec.number}
                className="space-y-2 border-b border-hairline pb-6 last:border-b-0 last:pb-0"
              >
                <h2 className="flex items-baseline gap-2.5 text-base sm:text-lg font-bold tracking-[-0.015em] text-ink">
                  <span className="font-mono text-xs font-semibold text-accent tabular-nums">
                    {sec.number}
                  </span>
                  <span>{sec.title}</span>
                </h2>
                <div className="space-y-2 pl-0 sm:pl-7 text-sm leading-relaxed text-ink-muted">
                  {sec.paragraphs.map((text) => (
                    <p key={text}>{text}</p>
                  ))}
                </div>
              </li>
            ))}
          </ol>

          <div className="border-t border-hairline pt-6">
            <Link
              to="/login?mode=daftar"
              className="t-press inline-flex min-h-12 w-full sm:w-auto items-center justify-center gap-2 rounded-full bg-ink px-6 text-sm font-semibold text-white no-underline hover:bg-ink-hover"
            >
              <ArrowLeft className="size-4" strokeWidth={2} aria-hidden="true" />
              <span>Kembali ke Halaman Daftar</span>
            </Link>
          </div>
        </article>
      </main>
    </div>
  )
}
