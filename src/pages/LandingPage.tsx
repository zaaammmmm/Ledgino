import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { AlertTriangle, CheckCircle2, RefreshCw } from 'lucide-react'
import { ScenarioSimulator } from '../components/Landing/ScenarioSimulator'
import { PublicHeader } from '../components/PublicHeader'

const FIELD_EVIDENCE = [
  {
    source: 'OJK & Indonesia Anti-Scam Centre (iasc.ojk.go.id)',
    title: 'Ancaman penipuan transaksi digital skala nasional',
    detail:
      'Sepanjang November 2024 hingga akhir 2026, laporan penipuan transaksi keuangan di Indonesia mendekati 800.000 laporan dengan total kerugian melampaui Rp9,1 triliun dan lebih dari 790.000 rekening terkait penipuan telah diblokir.',
  },
  {
    source: 'Bank Indonesia (BI) & ASPI (2024-2025)',
    title: 'Modus rekayasa bukti transfer pada pedagang kuliner',
    detail:
      'Peringatan resmi terkait rekayasa tangkapan layar bukti transfer dan pembayaran digital editan yang menyasar pedagang kuliner di jam antrean padat.',
  },
  {
    source: 'Kasus operasional katering & PO kuliner (2024-2025)',
    title: 'Kerugian ganda bahan baku dan slot kuota produksi',
    detail:
      'Pesanan fiktif dengan struk palsu memicu kerugian ganda: bahan baku segar terlanjur dimasak sekaligus kuota slot produksi pelanggan asli terampas.',
  },
] as const

const GUARANTEES = [
  {
    title: 'Kanal ganda satu kontrak JSON',
    detail:
      'Backend menerima pesan dan bukti bayar dari webhook Meta Cloud API maupun Simulator Inbox Web melalui endpoint internal yang identik.',
  },
  {
    title: 'Transaksi SQLx ACID dengan penguncian baris',
    detail:
      'Kueri FOR UPDATE menjamin kuota dapur tidak pernah negatif dan satu mutasi bank hanya bisa diklaim oleh satu pesanan.',
  },
  {
    title: 'Audit koreksi manusia dan masking privasi',
    detail:
      'Sistem menyimpan selisih usulan awal agen terhadap koreksi pemilik, menyamarkan nomor ponsel (62812****0101), dan menyediakan tombol kirim ulang outbox.',
  },
] as const

export function LandingPage() {
  useEffect(() => {
    document.title = 'Ledgino | Rekonsiliasi Mutasi & Alokasi Kuota Pre-Order'
    return () => {
      document.title = 'Ledgino'
    }
  }, [])

  return (
    <div className="min-h-dvh bg-canvas text-navy flex flex-col">
      <PublicHeader />

      <main className="mx-auto w-full max-w-6xl flex-1 space-y-16 px-4 py-8 sm:px-6 lg:py-12">
        <section className="rounded-[24px] bg-navy p-6 sm:p-10 lg:p-12 text-white">
          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-10">
            <div className="space-y-6 lg:col-span-7">
              <h1 className="text-[clamp(2rem,1.4rem+2.4vw,3.25rem)] font-bold leading-[1.12] tracking-[-0.02em] text-white text-balance">
                Rekonsiliasi mutasi pembayaran dan kuota pre-order tanpa salah
                alokasi.
              </h1>

              <p className="max-w-[58ch] text-base sm:text-lg leading-relaxed text-cream/90">
                Ledgino adalah agen AI kolaboratif berbasis{' '}
                <em>Human-in-the-Loop</em> untuk UMKM kuliner. Sistem memeriksa
                bukti transfer terhadap mutasi bank, menyesuaikan alokasi saat
                kuota terbatas, dan menahan pesanan bermasalah sebelum bahan
                dimasak.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  to="/login"
                  className="inline-flex min-h-12 items-center justify-center rounded-full bg-crimson px-6 py-3 text-sm sm:text-base font-semibold text-white transition-colors hover:bg-maroon"
                >
                  Masuk dengan Akun Demo Juri
                </Link>
                <Link
                  to="/preview"
                  className="inline-flex min-h-12 items-center justify-center rounded-full bg-white px-6 py-3 text-sm sm:text-base font-semibold text-navy transition-colors hover:bg-cream"
                >
                  Buka Tinjauan Baca-Saja
                </Link>
              </div>
            </div>

            <aside
              aria-label="Ringkasan Skenario A"
              className="lg:col-span-5 rounded-[22px] bg-cream p-5 sm:p-6 text-navy space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-navy/15 pb-3">
                <span className="font-display text-sm font-bold text-navy">
                  Ringkasan Skenario A: Sabtu Pagi
                </span>
                <span className="rounded bg-navy px-2 py-0.5 text-[11px] font-semibold text-cream">
                  [DATA SINTETIS DEMO]
                </span>
              </div>

              <dl className="grid grid-cols-2 gap-3 text-sm tabular-nums">
                <div>
                  <dt className="text-xs text-navy-muted">Stok Kloter Pagi</dt>
                  <dd className="text-lg font-bold text-navy">18 box</dd>
                </div>
                <div>
                  <dt className="text-xs text-navy-muted">Permintaan Masuk</dt>
                  <dd className="text-lg font-bold text-navy">25 box</dd>
                </div>
              </dl>

              <div className="rounded-[12px] border border-sky/45 bg-sky-tint p-3.5 text-xs leading-relaxed text-navy">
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
                <div className="flex items-center justify-between gap-2 rounded bg-maroon px-3 py-2 text-white">
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <AlertTriangle
                      className="size-3.5 shrink-0"
                      aria-hidden="true"
                    />
                    [RISIKO TINGGI: SELISIH MUTASI]
                  </span>
                  <span className="font-semibold tabular-nums">8 box</span>
                </div>
                <div className="flex items-center justify-between gap-2 rounded bg-valid px-3 py-2 text-white">
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <CheckCircle2
                      className="size-3.5 shrink-0"
                      aria-hidden="true"
                    />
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

        <section aria-labelledby="problem-heading" className="space-y-6">
          <div className="max-w-3xl space-y-2">
            <h2
              id="problem-heading"
              className="text-2xl sm:text-3xl font-bold tracking-[-0.02em] text-navy"
            >
              Mengapa rekonsiliasi manual gagal di jam sibuk dapur pre-order
            </h2>
            <p className="text-base leading-relaxed text-navy-muted">
              Pencatatan <em>first-come-first-served</em> tanpa verifikasi
              mutasi terlebih dahulu membuat struk editan merebut kuota
              pelanggan asli.
            </p>
          </div>

          <div className="divide-y divide-navy/12 rounded-[24px] border border-navy/15 bg-white">
            {FIELD_EVIDENCE.map((item) => (
              <article
                key={item.title}
                className="grid grid-cols-1 gap-3 p-6 lg:grid-cols-12 lg:gap-8"
              >
                <div className="lg:col-span-5 space-y-1">
                  <p className="text-xs font-semibold text-navy-muted">
                    {item.source}
                  </p>
                  <h3 className="text-base font-bold text-navy">
                    {item.title}
                  </h3>
                </div>
                <p className="lg:col-span-7 text-sm sm:text-base leading-relaxed text-navy-muted">
                  {item.detail}
                </p>
              </article>
            ))}
          </div>
        </section>

        <section aria-labelledby="simulation-heading" className="space-y-6">
          <div className="max-w-3xl space-y-2">
            <h2
              id="simulation-heading"
              className="text-2xl sm:text-3xl font-bold tracking-[-0.02em] text-navy"
            >
              Simulasi tiga skenario Adaptive Re-Planning
            </h2>
            <p className="text-base leading-relaxed text-navy-muted">
              Uji bagaimana agen mengubah strategi secara terukur saat
              menghadapi defisit semu, defisit kuota valid, atau klaim ganda
              bukti transfer dalam maksimal 6 langkah.
            </p>
          </div>

          <ScenarioSimulator />
        </section>

        <section aria-labelledby="hitl-heading" className="space-y-6">
          <div className="max-w-3xl space-y-2">
            <h2
              id="hitl-heading"
              className="text-2xl sm:text-3xl font-bold tracking-[-0.02em] text-navy"
            >
              Kendali manusia berjenjang risiko (Risk-Tiered HITL)
            </h2>
            <p className="text-base leading-relaxed text-navy-muted">
              Seluruh aksi yang memotong kuota stok atau menahan pesanan wajib
              berhenti di antrean persetujuan pemilik UMKM.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <article className="rounded-[24px] border border-sky/50 bg-sky-tint p-6 sm:p-8 space-y-4">
              <span className="inline-flex items-center rounded bg-navy px-2.5 py-1 text-xs font-semibold text-white">
                [PERLU KONFIRMASI KUOTA]
              </span>
              <h3 className="text-xl font-bold text-navy">
                Medium-Risk Editable Batch Gate
              </h3>
              <p className="text-sm leading-relaxed text-navy-muted">
                Untuk alokasi pesanan bermutasi valid dan penawaran jadwal
                pengganti. Pemilik dapat menyunting jumlah box, catatan dapur,
                serta draf pesan balasan sebelum menyetujui secara serentak.
              </p>
              <p className="font-mono text-xs text-navy">
                propose_confirm_and_allocate · propose_reschedule_offer
              </p>
            </article>

            <article className="rounded-[24px] bg-maroon p-6 sm:p-8 text-white space-y-4">
              <span className="inline-flex items-center gap-1.5 rounded bg-white/15 px-2.5 py-1 text-xs font-semibold text-cream">
                <AlertTriangle className="size-3.5" aria-hidden="true" />
                [RISIKO TINGGI: SELISIH MUTASI]
              </span>
              <h3 className="text-xl font-bold text-white">
                High-Risk Individual Hard Gate (1-per-1)
              </h3>
              <p className="text-sm leading-relaxed text-cream">
                Khusus ketidaksesuaian nominal, mutasi tak ditemukan, atau klaim
                ganda. Pemilik memutuskan satu per satu tanpa tombol persetujuan
                massal, sambil menyiapkan bundel PDF bukti siap lapor{' '}
                <code className="font-mono text-xs">iasc.ojk.go.id</code>.
              </p>
              <p className="font-mono text-xs text-cream/90">
                propose_fraud_hold_and_report · Tanpa vonis otomatis
              </p>
            </article>
          </div>
        </section>

        <section
          aria-labelledby="architecture-heading"
          className="rounded-[24px] border border-navy/15 bg-cream p-6 sm:p-10 space-y-6"
        >
          <div className="max-w-3xl space-y-2">
            <h2
              id="architecture-heading"
              className="text-2xl sm:text-3xl font-bold tracking-[-0.02em] text-navy"
            >
              Satu kontrak kanal ganda dengan jaminan transaksi ACID &amp; audit
            </h2>
            <p className="text-base leading-relaxed text-navy-muted">
              Baik pesan masuk dari kanal produksi maupun uji juri diproses
              lewat alur basis data dan pencatatan audit yang identik.
            </p>
          </div>

          <dl className="divide-y divide-navy/15 border-t border-navy/15">
            {GUARANTEES.map((item) => (
              <div
                key={item.title}
                className="grid grid-cols-1 gap-2 py-5 lg:grid-cols-12 lg:gap-8"
              >
                <dt className="lg:col-span-4 font-display text-base font-bold text-navy">
                  {item.title}
                </dt>
                <dd className="lg:col-span-8 text-sm sm:text-base leading-relaxed text-navy-muted">
                  {item.detail}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        <section
          aria-labelledby="closing-cta-heading"
          className="rounded-[24px] bg-navy px-6 py-10 sm:px-12 sm:py-14 text-center text-white space-y-5"
        >
          <h2
            id="closing-cta-heading"
            className="mx-auto max-w-[24ch] text-2xl sm:text-4xl font-bold leading-tight tracking-[-0.02em] text-white"
          >
            Uji meja kerja penuh atau tinjau hasil rekonsiliasi tanpa login.
          </h2>
          <p className="mx-auto max-w-[56ch] text-base leading-relaxed text-cream/90">
            Dewan Juri dapat masuk menggunakan Akun Demo pada halaman{' '}
            <code className="font-mono text-sm text-cream">/login</code>,
            sedangkan pemindai QR Code Poster dapat langsung melihat hasil
            rekonsiliasi di{' '}
            <code className="font-mono text-sm text-cream">/preview</code>.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              to="/login"
              className="inline-flex min-h-12 items-center justify-center rounded-full bg-crimson px-7 py-3 text-base font-semibold text-white transition-colors hover:bg-maroon"
            >
              Masuk dengan Akun Demo Juri
            </Link>
            <Link
              to="/preview"
              className="inline-flex min-h-12 items-center justify-center rounded-full bg-cream px-7 py-3 text-base font-semibold text-navy transition-colors hover:bg-white"
            >
              Buka Tinjauan Baca-Saja
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-navy/12 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-6 text-sm text-navy-muted sm:px-6">
          <div className="space-y-1">
            <p className="font-display font-bold text-navy">Ledgino</p>
            <p className="text-xs">
              100% Data Sintetis Demo · Tanpa Merek Pihak Ketiga
            </p>
          </div>
          <nav
            aria-label="Navigasi Footer"
            className="flex flex-wrap items-center gap-5 font-medium"
          >
            <Link to="/" className="hover:text-navy">
              Beranda
            </Link>
            <Link to="/preview" className="hover:text-navy">
              Tinjauan Baca-Saja
            </Link>
            <Link to="/login" className="hover:text-navy">
              Masuk Akun Demo
            </Link>
            <Link to="/dashboard" className="hover:text-navy">
              Meja Kerja
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  )
}
