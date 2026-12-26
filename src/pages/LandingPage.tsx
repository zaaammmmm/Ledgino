import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { AlertTriangle, CheckCircle2, RefreshCw } from 'lucide-react'
import { ScenarioSimulator } from '../components/Landing/ScenarioSimulator'
import { PublicHeader } from '../components/PublicHeader'

const FIELD_EVIDENCE = [
  {
    source: 'OJK & Indonesia Anti-Scam Centre (iasc.ojk.go.id)',
    highlight: '~800 ribu laporan · > Rp9,1 triliun kerugian',
    title: 'Ancaman penipuan transaksi digital skala nasional',
    detail:
      'Sepanjang November 2024 hingga akhir 2026, laporan penipuan transaksi keuangan di Indonesia mendekati 800.000 laporan dengan lebih dari 790.000 rekening terkait penipuan telah diblokir.',
  },
  {
    source: 'Bank Indonesia (BI) & ASPI (2024-2025)',
    highlight: 'Peringatan resmi struk digital editan',
    title: 'Modus rekayasa bukti transfer pada pedagang kuliner',
    detail:
      'BI bersama ASPI mengeluarkan peringatan resmi mengenai rekayasa tangkapan layar bukti transfer dan pembayaran digital editan yang menyasar pedagang kuliner saat antrean padat.',
  },
  {
    source: 'Kasus operasional katering & PO kuliner (2024-2025)',
    highlight: 'Kerugian ganda bahan baku & kuota',
    title: 'Bahan terlanjur dimasak dan kuota pelanggan asli terampas',
    detail:
      'Pesanan fiktif dengan bukti bayar palsu membuat bahan baku segar terlanjur diolah sekaligus menghilangkan slot kuota produksi yang seharusnya dibeli pelanggan asli.',
  },
] as const

const GUARANTEES = [
  {
    title: 'Kanal ganda satu kontrak JSON',
    detail:
      'Meta WhatsApp Cloud API (Test Number + System User Permanent Token) dan Simulator Inbox Web mengirim payload identik ke endpoint internal yang sama.',
  },
  {
    title: 'Transaksi SQLx ACID dengan penguncian baris',
    detail:
      'Kueri SELECT ... FOR UPDATE dan constraint PostgreSQL menjamin kuota dapur tidak pernah negatif serta satu mutasi bank hanya diklaim satu pesanan.',
  },
  {
    title: 'Batas 6 langkah agen dan cache JSON struk',
    detail:
      'Siklus penalaran dibatasi maksimal 6 model turns dengan cache ekstraksi struk (~40-80 token) agar biaya API terkendali dan latensi tetap rendah.',
  },
  {
    title: 'Jejak audit perbandingan dan masking privasi',
    detail:
      'Sistem merekam perbandingan usulan awal agen terhadap koreksi akhir manusia, menyamarkan nomor ponsel (62812****0101), dan mendukung kirim ulang outbox.',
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

      <main className="flex-1">
        {/* 1. Hero Gelap (#0C324A) + Pendar Hangat + Tumpukan Kartu Miring Skenario A */}
        <section
          data-surface="dark"
          className="relative overflow-x-clip bg-navy text-white"
          style={{
            backgroundImage:
              'radial-gradient(620px circle at 12% 18%, rgba(193, 23, 32, 0.22), transparent 62%), radial-gradient(560px circle at 88% 76%, rgba(103, 156, 188, 0.24), transparent 60%)',
          }}
        >
          <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:py-20">
            <div className="space-y-6 lg:col-span-7">
              <h1 className="text-[clamp(2.4rem,4.8vw,4rem)] font-bold leading-[1.08] tracking-[-0.025em] text-white text-balance">
                Rekonsiliasi mutasi pembayaran dan kuota pre-order tanpa salah
                alokasi.
              </h1>

              <p className="max-w-[56ch] text-base sm:text-lg leading-relaxed text-cream/90">
                Meja kerja agen AI berbasis <em>Human-in-the-Loop</em> untuk
                pemilik UMKM kuliner. Sistem memverifikasi struk terhadap mutasi
                bank, mengatur ulang alokasi saat kuota terbatas, dan menahan
                pesanan bermasalah sebelum bahan dimasak.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  to="/login"
                  className="inline-flex min-h-12 items-center justify-center rounded-full bg-crimson px-6 py-3 text-sm sm:text-base font-semibold text-white transition-colors hover:bg-maroon"
                >
                  Masuk Akun Demo Juri
                </Link>
                <Link
                  to="/preview"
                  className="inline-flex min-h-12 items-center justify-center rounded-full bg-surface px-6 py-3 text-sm sm:text-base font-semibold text-navy transition-colors hover:bg-cream"
                >
                  Lihat Meja Kerja 3-Panel
                </Link>
              </div>
            </div>

            <div className="relative lg:col-span-5 lg:py-4">
              <div
                aria-hidden="true"
                className="pointer-events-none hidden lg:block absolute inset-2 -rotate-2 rounded-[22px] border border-white/15 bg-navy-soft"
              />
              <aside
                aria-label="Ringkasan Skenario A"
                className="relative rounded-[22px] border border-navy/14 bg-cream p-5 sm:p-6 text-navy space-y-4 lg:rotate-1 motion-reduce:rotate-0 transition-transform duration-200 lg:hover:rotate-0"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-navy/14 pb-3">
                  <span className="font-display text-sm font-bold text-navy">
                    Skenario A: Sabtu Pagi
                  </span>
                  <span className="rounded bg-navy px-2 py-0.5 text-[11px] font-semibold text-cream">
                    [DATA SINTETIS DEMO]
                  </span>
                </div>

                <dl className="grid grid-cols-2 gap-3 text-sm tabular-nums">
                  <div>
                    <dt className="text-xs text-navy-muted">Stok Kloter Pagi</dt>
                    <dd className="text-xl font-bold text-navy">18 box</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-navy-muted">Permintaan Masuk</dt>
                    <dd className="text-xl font-bold text-navy">25 box</dd>
                  </div>
                </dl>

                <div className="rounded-[12px] border border-sky/45 bg-sky-tint p-3.5 text-xs leading-relaxed text-navy">
                  <p className="inline-flex items-center gap-1.5 font-semibold">
                    <RefreshCw className="size-3.5 shrink-0" aria-hidden="true" />
                    Adaptive Re-Planning Aktif
                  </p>
                  <p className="mt-1">
                    Tunda penolakan kuota; cocokkan mutasi 4 struk terlebih
                    dahulu sebelum mengunci stok dapur.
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
          </div>
        </section>

        {/* 2. Masalah & Bukti Nyata (#F8F9FA) */}
        <section
          aria-labelledby="problem-heading"
          className="bg-canvas py-16 lg:py-20"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6 grid grid-cols-1 gap-10 lg:grid-cols-12">
            <div className="space-y-3 lg:col-span-4">
              <h2
                id="problem-heading"
                className="text-[clamp(1.85rem,3.4vw,2.75rem)] font-bold leading-[1.12] tracking-[-0.02em] text-navy"
              >
                Masalah nyata di jam sibuk dapur pre-order
              </h2>
              <p className="text-base leading-relaxed text-navy-muted">
                Pencatatan <em>first-come-first-served</em> tanpa mencocokkan
                mutasi bank membuat bukti transfer editan memakan kuota
                pelanggan asli.
              </p>
            </div>

            <div className="divide-y divide-navy/14 rounded-[24px] border border-navy/14 bg-surface lg:col-span-8">
              {FIELD_EVIDENCE.map((item) => (
                <article key={item.title} className="space-y-2 p-6 sm:p-7">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="text-xs font-semibold text-navy-muted">
                      {item.source}
                    </p>
                    <p className="text-sm font-bold tabular-nums text-maroon">
                      {item.highlight}
                    </p>
                  </div>
                  <h3 className="text-base sm:text-lg font-bold text-navy">
                    {item.title}
                  </h3>
                  <p className="text-sm sm:text-base leading-relaxed text-navy-muted">
                    {item.detail}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* 3. Simulasi Interaktif 3 Skenario (#0C324A) */}
        <section
          data-surface="dark"
          aria-labelledby="simulation-heading"
          className="bg-navy py-16 lg:py-20 text-white"
        >
          <div className="mx-auto max-w-6xl space-y-8 px-4 sm:px-6">
            <div className="max-w-3xl space-y-2">
              <h2
                id="simulation-heading"
                className="text-[clamp(1.85rem,3.4vw,2.75rem)] font-bold leading-[1.12] tracking-[-0.02em] text-white"
              >
                Simulasi tiga skenario Adaptive Re-Planning
              </h2>
              <p className="text-base leading-relaxed text-cream/90">
                Uji bagaimana agen mengubah strategi secara terukur saat
                menghadapi defisit semu, defisit kuota valid, atau klaim ulang
                bukti transfer dalam maksimal 6 langkah.
              </p>
            </div>

            <ScenarioSimulator />
          </div>
        </section>

        {/* 4. Risk-Tiered HITL (#FFFFFF) */}
        <section
          aria-labelledby="hitl-heading"
          className="bg-surface py-16 lg:py-20"
        >
          <div className="mx-auto max-w-6xl space-y-8 px-4 sm:px-6">
            <div className="max-w-3xl space-y-2">
              <h2
                id="hitl-heading"
                className="text-[clamp(1.85rem,3.4vw,2.75rem)] font-bold leading-[1.12] tracking-[-0.02em] text-navy"
              >
                Kendali manusia berjenjang risiko (Risk-Tiered HITL)
              </h2>
              <p className="text-base leading-relaxed text-navy-muted">
                Seluruh aksi yang memotong kuota stok atau menahan pesanan wajib
                berhenti di antrean persetujuan pemilik UMKM.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <article className="rounded-[24px] border border-navy/14 bg-cream p-6 sm:p-8 space-y-4">
                <span className="inline-flex items-center rounded bg-navy px-2.5 py-1 text-xs font-semibold text-cream">
                  [PERLU KONFIRMASI KUOTA]
                </span>
                <h3 className="text-xl font-bold text-navy">
                  Medium-Risk Editable Batch Gate
                </h3>
                <p className="text-sm sm:text-base leading-relaxed text-navy-muted">
                  Untuk alokasi pesanan bermutasi valid dan penawaran jadwal
                  pengganti. Pemilik dapat menyunting jumlah box, catatan dapur,
                  serta draf pesan balasan sebelum menyetujui secara serentak.
                </p>
                <p className="font-mono text-xs text-navy">
                  propose_confirm_and_allocate · propose_reschedule_offer
                </p>
              </article>

              <article
                data-surface="dark"
                className="rounded-[24px] bg-navy p-6 sm:p-8 text-white space-y-4"
              >
                <span className="inline-flex items-center gap-1.5 rounded bg-maroon px-2.5 py-1 text-xs font-semibold text-white">
                  <AlertTriangle className="size-3.5" aria-hidden="true" />
                  [RISIKO TINGGI: SELISIH MUTASI]
                </span>
                <h3 className="text-xl font-bold text-white">
                  High-Risk Individual Hard Gate (1-per-1)
                </h3>
                <p className="text-sm sm:text-base leading-relaxed text-cream">
                  Khusus ketidaksesuaian nominal, mutasi tak ditemukan, atau
                  klaim ganda. Pemilik memutuskan satu per satu tanpa tombol
                  persetujuan massal, sambil menyiapkan bundel PDF bukti siap
                  lapor <code className="font-mono text-xs">iasc.ojk.go.id</code>.
                </p>
                <p className="font-mono text-xs text-cream/85">
                  propose_fraud_hold_and_report · Tanpa vonis otomatis
                </p>
              </article>
            </div>
          </div>
        </section>

        {/* 5. Kanal Ganda & Jaminan Teknis (#F8F9FA) */}
        <section
          aria-labelledby="architecture-heading"
          className="bg-canvas py-16 lg:py-20"
        >
          <div className="mx-auto max-w-6xl space-y-8 px-4 sm:px-6">
            <div className="max-w-3xl space-y-2">
              <h2
                id="architecture-heading"
                className="text-[clamp(1.85rem,3.4vw,2.75rem)] font-bold leading-[1.12] tracking-[-0.02em] text-navy"
              >
                Kanal ganda dan jaminan transaksi ACID
              </h2>
              <p className="text-base leading-relaxed text-navy-muted">
                Baik pesan masuk dari kanal produksi maupun uji juri diproses
                lewat alur basis data, pengaman biaya token, dan pencatatan
                audit yang identik.
              </p>
            </div>

            <dl className="divide-y divide-navy/14 border-y border-navy/14">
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
          </div>
        </section>

        {/* 6. Closing CTA (#0C324A) */}
        <section
          data-surface="dark"
          aria-labelledby="closing-cta-heading"
          className="bg-navy py-16 lg:py-20 text-center text-white"
        >
          <div className="mx-auto max-w-4xl space-y-5 px-4 sm:px-6">
            <h2
              id="closing-cta-heading"
              className="mx-auto max-w-[24ch] text-[clamp(1.85rem,3.4vw,2.75rem)] font-bold leading-[1.12] tracking-[-0.02em] text-white"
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
                Masuk Akun Demo Juri
              </Link>
              <Link
                to="/preview"
                className="inline-flex min-h-12 items-center justify-center rounded-full bg-cream px-7 py-3 text-base font-semibold text-navy transition-colors hover:bg-surface"
              >
                Buka Tinjauan Baca-Saja
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-navy/14 bg-surface">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-6 text-sm text-navy-muted sm:px-6">
          <div className="space-y-1">
            <p className="font-display font-bold text-navy">Ledgino</p>
            <p className="text-xs">
              [DATA SINTETIS DEMO] · Tech League 2026 · Tanpa Merek Pihak Ketiga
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
