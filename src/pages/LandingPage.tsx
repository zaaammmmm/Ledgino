import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Database,
  FileCheck2,
  MessageSquare,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react'
import { ScenarioSimulator } from '../components/Landing/ScenarioSimulator'
import { PublicHeader } from '../components/PublicHeader'

const FIELD_EVIDENCE = [
  {
    source: 'OJK & Indonesia Anti-Scam Centre (iasc.ojk.go.id)',
    title: 'Ancaman Penipuan Transaksi Digital Skala Nasional',
    detail:
      'Sepanjang November 2024 hingga akhir 2026, laporan penipuan transaksi keuangan di Indonesia mendekati 800.000 laporan dengan total kerugian melampaui Rp9,1 triliun dan lebih dari 790.000 rekening terkait penipuan telah diblokir.',
  },
  {
    source: 'Bank Indonesia (BI) & ASPI · 2024–2025',
    title: 'Modus Rekayasa Bukti Transfer pada Pedagang Kuliner',
    detail:
      'Peringatan resmi terkait rekayasa tangkapan layar bukti transfer dan pembayaran digital editan yang menyasar pedagang kuliner di jam antrean padat.',
  },
  {
    source: 'Kasus Operasional Katering & PO Kuliner · 2024–2025',
    title: 'Kerugian Ganda Bahan Baku & Slot Kuota Produksi',
    detail:
      'Pesanan fiktif dengan struk palsu memicu kerugian ganda: bahan baku segar terlanjur dimasak sekaligus kuota slot produksi pelanggan asli terampas.',
  },
] as const

export function LandingPage() {
  useEffect(() => {
    document.title = 'Ledgino — Rekonsiliasi Mutasi & Alokasi Kuota Pre-Order'
    return () => {
      document.title = 'Ledgino'
    }
  }, [])

  return (
    <div className="min-h-dvh bg-[#F8F9FA] text-[#0C324A] flex flex-col">
      <PublicHeader />

      <main className="mx-auto w-full max-w-6xl flex-1 space-y-16 px-4 py-8 sm:px-6 lg:py-12">
        {/* Bagian 1: Hero Gelap #0C324A + Ringkasan Skenario A */}
        <section className="rounded-[24px] bg-[#0C324A] p-6 sm:p-10 lg:p-12 text-white">
          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-10">
            <div className="space-y-6 lg:col-span-7">
              <h1 className="text-[clamp(2rem,1.4rem+2.4vw,3.25rem)] font-bold leading-[1.12] tracking-[-0.02em] text-white text-balance">
                Rekonsiliasi mutasi pembayaran dan kuota pre-order tanpa salah
                alokasi.
              </h1>

              <p className="max-w-[58ch] text-base sm:text-lg leading-relaxed text-[#FEF1D5]/90">
                Ledgino adalah agen AI kolaboratif berbasis{' '}
                <em>Human-in-the-Loop</em> untuk UMKM kuliner. Sistem memeriksa
                bukti transfer terhadap mutasi bank, menyesuaikan alokasi saat
                kuota terbatas, dan menahan pesanan bermasalah sebelum bahan
                dimasak.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  to="/login"
                  className="inline-flex min-h-12 items-center gap-2 rounded-full bg-[#C11720] px-6 py-3 text-sm sm:text-base font-semibold text-white transition-colors hover:bg-[#7A070B]"
                >
                  Masuk dengan Akun Demo Juri
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
                <Link
                  to="/preview"
                  className="inline-flex min-h-12 items-center justify-center rounded-full bg-white px-6 py-3 text-sm sm:text-base font-semibold text-[#0C324A] transition-colors hover:bg-[#FEF1D5]"
                >
                  Buka Tinjauan Baca-Saja
                </Link>
              </div>
            </div>

            <aside
              aria-label="Ringkasan Skenario A"
              className="lg:col-span-5 rounded-[22px] bg-[#FEF1D5] p-5 sm:p-6 text-[#0C324A] space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#0C324A]/15 pb-3">
                <span className="font-display text-sm font-bold text-[#0C324A]">
                  Ringkasan Skenario A · Sabtu Pagi
                </span>
                <span className="rounded bg-[#0C324A] px-2 py-0.5 font-mono text-[11px] font-medium text-[#FEF1D5]">
                  [DATA SINTETIS DEMO]
                </span>
              </div>

              <dl className="grid grid-cols-2 gap-3 text-sm tabular-nums">
                <div>
                  <dt className="text-xs text-[#355872]">Stok Kloter Pagi</dt>
                  <dd className="text-lg font-bold text-[#0C324A]">18 box</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#355872]">Permintaan Masuk</dt>
                  <dd className="text-lg font-bold text-[#0C324A]">25 box</dd>
                </div>
              </dl>

              <div className="rounded-[12px] border border-[#679CBC]/45 bg-[#EBF3F8] p-3.5 text-xs leading-relaxed text-[#0C324A]">
                <p className="inline-flex items-center gap-1.5 font-semibold">
                  <RefreshCw className="size-3.5 shrink-0" aria-hidden="true" />
                  Adaptive Re-Planning Aktif
                </p>
                <p className="mt-1">
                  Tunda penolakan kuota; cocokkan mutasi 4 struk terlebih dahulu
                  sebelum mengunci stok dapur.
                </p>
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2 rounded bg-[#7A070B] px-3 py-2 text-white">
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <AlertTriangle className="size-3.5 shrink-0" aria-hidden="true" />
                    [RISIKO TINGGI: SELISIH MUTASI]
                  </span>
                  <span className="font-semibold tabular-nums">8 box</span>
                </div>
                <div className="flex items-center justify-between gap-2 rounded bg-[#166534] px-3 py-2 text-white">
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <CheckCircle2 className="size-3.5 shrink-0" aria-hidden="true" />
                    Alokasi Valid Terkonfirmasi
                  </span>
                  <span className="font-semibold tabular-nums">
                    17 / 18 box
                  </span>
                </div>
              </div>
            </aside>
          </div>
        </section>

        {/* Bagian 2: Masalah Lapangan & 3 Bukti Nyata PRD Bab 2.1 */}
        <section aria-labelledby="problem-heading" className="space-y-6">
          <div className="max-w-3xl space-y-2">
            <h2
              id="problem-heading"
              className="text-2xl sm:text-3xl font-bold tracking-[-0.02em] text-[#0C324A]"
            >
              Mengapa rekonsiliasi manual gagal di jam sibuk dapur pre-order
            </h2>
            <p className="text-base leading-relaxed text-[#355872]">
              Pencatatan <em>first-come-first-served</em> tanpa verifikasi
              mutasi terlebih dahulu membuat struk editan merebut kuota
              pelanggan asli.
            </p>
          </div>

          <div className="divide-y divide-[#0C324A]/12 rounded-[24px] border border-[#0C324A]/15 bg-white">
            {FIELD_EVIDENCE.map((item) => (
              <article
                key={item.title}
                className="grid grid-cols-1 gap-3 p-6 lg:grid-cols-12 lg:gap-8"
              >
                <div className="lg:col-span-5 space-y-1">
                  <p className="font-mono text-xs font-medium text-[#355872]">
                    {item.source}
                  </p>
                  <h3 className="text-base font-bold text-[#0C324A]">
                    {item.title}
                  </h3>
                </div>
                <p className="lg:col-span-7 text-sm sm:text-base leading-relaxed text-[#355872]">
                  {item.detail}
                </p>
              </article>
            ))}
          </div>
        </section>

        {/* Bagian 3: Simulasi Interaktif 3 Skenario Adaptive Re-Planning */}
        <section aria-labelledby="simulation-heading" className="space-y-6">
          <div className="max-w-3xl space-y-2">
            <h2
              id="simulation-heading"
              className="text-2xl sm:text-3xl font-bold tracking-[-0.02em] text-[#0C324A]"
            >
              Simulasi tiga skenario Adaptive Re-Planning
            </h2>
            <p className="text-base leading-relaxed text-[#355872]">
              Uji bagaimana agen mengubah strategi secara terukur saat
              menghadapi defisit semu, defisit kuota valid, atau klaim ganda
              bukti transfer dalam maksimal 6 langkah.
            </p>
          </div>

          <ScenarioSimulator />
        </section>

        {/* Bagian 4: Perbandingan Risk-Tiered HITL */}
        <section aria-labelledby="hitl-heading" className="space-y-6">
          <div className="max-w-3xl space-y-2">
            <h2
              id="hitl-heading"
              className="text-2xl sm:text-3xl font-bold tracking-[-0.02em] text-[#0C324A]"
            >
              Kendali manusia berjenjang risiko (Risk-Tiered HITL)
            </h2>
            <p className="text-base leading-relaxed text-[#355872]">
              Seluruh aksi yang memotong kuota stok atau menahan pesanan wajib
              berhenti di antrean persetujuan pemilik UMKM.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <article className="rounded-[24px] border border-[#679CBC]/50 bg-[#EBF3F8] p-6 sm:p-8 space-y-4">
              <span className="inline-flex items-center gap-1.5 rounded bg-[#0C324A] px-2.5 py-1 font-mono text-xs font-medium text-white">
                <ShieldCheck className="size-3.5" aria-hidden="true" />
                [PERLU KONFIRMASI KUOTA]
              </span>
              <h3 className="text-xl font-bold text-[#0C324A]">
                Medium-Risk Editable Batch Gate
              </h3>
              <p className="text-sm leading-relaxed text-[#355872]">
                Untuk alokasi pesanan bermutasi valid dan penawaran jadwal
                pengganti. Pemilik dapat menyunting jumlah box, catatan dapur,
                serta draf pesan balasan sebelum menyetujui secara serentak.
              </p>
              <p className="font-mono text-xs text-[#0C324A]">
                propose_confirm_and_allocate · propose_reschedule_offer
              </p>
            </article>

            <article className="rounded-[24px] bg-[#7A070B] p-6 sm:p-8 text-white space-y-4">
              <span className="inline-flex items-center gap-1.5 rounded bg-white/15 px-2.5 py-1 font-mono text-xs font-medium text-[#FEF1D5]">
                <AlertTriangle className="size-3.5" aria-hidden="true" />
                [RISIKO TINGGI: SELISIH MUTASI]
              </span>
              <h3 className="text-xl font-bold text-white">
                High-Risk Individual Hard Gate (1-per-1)
              </h3>
              <p className="text-sm leading-relaxed text-[#FEF1D5]">
                Khusus ketidaksesuaian nominal, mutasi tak ditemukan, atau klaim
                ganda. Wajib diputuskan satu per satu tanpa tombol persetujuan
                massal, serta menyiapkan bundel PDF bukti siap lapor{' '}
                <span className="font-mono">iasc.ojk.go.id</span>.
              </p>
              <p className="font-mono text-xs text-[#FEF1D5]/90">
                propose_fraud_hold_and_report · Tanpa vonis otomatis
              </p>
            </article>
          </div>
        </section>

        {/* Bagian 5: Integrasi Kanal Ganda & Jaminan ACID / Audit */}
        <section
          aria-labelledby="architecture-heading"
          className="rounded-[24px] border border-[#0C324A]/15 bg-[#FEF1D5] p-6 sm:p-10 space-y-6"
        >
          <div className="max-w-3xl space-y-2">
            <h2
              id="architecture-heading"
              className="text-2xl sm:text-3xl font-bold tracking-[-0.02em] text-[#0C324A]"
            >
              Satu kontrak kanal ganda dengan jaminan transaksi ACID &amp; audit
            </h2>
            <p className="text-base leading-relaxed text-[#355872]">
              Baik pesan masuk dari kanal produksi maupun uji juri diproses
              lewat alur basis data dan pencatatan audit yang identik.
            </p>
          </div>

          <div className="grid grid-cols-1 divide-y md:grid-cols-3 md:divide-y-0 md:divide-x divide-[#0C324A]/15 rounded-[22px] border border-[#0C324A]/15 bg-white">
            <div className="p-6 space-y-2">
              <MessageSquare
                className="size-5 text-[#0C324A]"
                aria-hidden="true"
              />
              <h3 className="text-base font-bold text-[#0C324A]">
                Kanal Ganda Identik
              </h3>
              <p className="text-sm leading-relaxed text-[#355872]">
                Menerima pesan dan bukti bayar dari webhook Meta Cloud API
                maupun Simulator Inbox Web lewat kontrak JSON tunggal.
              </p>
            </div>

            <div className="p-6 space-y-2">
              <Database
                className="size-5 text-[#0C324A]"
                aria-hidden="true"
              />
              <h3 className="text-base font-bold text-[#0C324A]">
                Transaksi SQLx ACID
              </h3>
              <p className="text-sm leading-relaxed text-[#355872]">
                Penguncian <code className="font-mono text-xs">FOR UPDATE</code>{' '}
                menjamin kuota dapur tidak pernah negatif dan satu mutasi bank
                hanya diklaim satu pesanan.
              </p>
            </div>

            <div className="p-6 space-y-2">
              <FileCheck2
                className="size-5 text-[#0C324A]"
                aria-hidden="true"
              />
              <h3 className="text-base font-bold text-[#0C324A]">
                Audit Koreksi &amp; Privasi
              </h3>
              <p className="text-sm leading-relaxed text-[#355872]">
                Menyimpan selisih usulan awal agen terhadap koreksi manusia,
                masking nomor (<code className="font-mono text-xs">62812****0101</code>),
                dan tombol kirim ulang outbox.
              </p>
            </div>
          </div>
        </section>

        {/* Bagian 6: Closing CTA */}
        <section
          aria-labelledby="closing-cta-heading"
          className="rounded-[24px] bg-[#0C324A] px-6 py-10 sm:px-12 sm:py-14 text-center text-white space-y-5"
        >
          <h2
            id="closing-cta-heading"
            className="mx-auto max-w-[24ch] text-2xl sm:text-4xl font-bold leading-tight tracking-[-0.02em] text-white"
          >
            Uji meja kerja penuh atau tinjau hasil rekonsiliasi tanpa login.
          </h2>
          <p className="mx-auto max-w-[56ch] text-base leading-relaxed text-[#FEF1D5]/90">
            Dewan Juri dapat masuk menggunakan Akun Demo pada halaman{' '}
            <code className="font-mono text-sm text-[#FEF1D5]">/login</code>,
            sedangkan pemindai QR Code Poster dapat langsung melihat hasil
            rekonsiliasi di{' '}
            <code className="font-mono text-sm text-[#FEF1D5]">/preview</code>.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              to="/login"
              className="inline-flex min-h-12 items-center gap-2 rounded-full bg-[#C11720] px-7 py-3 text-base font-semibold text-white transition-colors hover:bg-[#7A070B]"
            >
              Masuk dengan Akun Demo Juri
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            <Link
              to="/preview"
              className="inline-flex min-h-12 items-center justify-center rounded-full bg-[#FEF1D5] px-7 py-3 text-base font-semibold text-[#0C324A] transition-colors hover:bg-white"
            >
              Buka Tinjauan Baca-Saja
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#0C324A]/12 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-6 text-sm text-[#355872] sm:px-6">
          <div className="space-y-1">
            <p className="font-display font-bold text-[#0C324A]">Ledgino</p>
            <p className="text-xs">
              100% Data Sintetis Demo · Tanpa Merek Pihak Ketiga
            </p>
          </div>
          <nav
            aria-label="Navigasi Footer"
            className="flex flex-wrap items-center gap-5 font-medium"
          >
            <Link to="/" className="hover:text-[#0C324A]">
              Beranda
            </Link>
            <Link to="/preview" className="hover:text-[#0C324A]">
              Tinjauan Baca-Saja
            </Link>
            <Link to="/login" className="hover:text-[#0C324A]">
              Masuk Akun Demo
            </Link>
            <Link to="/dashboard" className="hover:text-[#0C324A]">
              Meja Kerja
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  )
}
