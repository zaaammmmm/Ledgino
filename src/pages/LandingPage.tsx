import { useEffect } from 'react'
import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { AgentPrinciplesSection } from '../components/Landing/AgentPrinciplesSection'
import { LedginoHero } from '../components/Landing/LedginoHero'
import { ProblemSection } from '../components/Landing/ProblemSection'
import { ScenarioSimulator } from '../components/Landing/ScenarioSimulator'
import { VerificationGateSection } from '../components/Landing/VerificationGateSection'
import { PublicHeader } from '../components/PublicHeader'

export function LandingPage() {
  useEffect(() => {
    document.title = 'Ledgino | Buku Kas Rekonsiliasi & Kuota Pre-Order Kuliner'
    return () => {
      document.title = 'Ledgino'
    }
  }, [])

  return (
    <div className="flex min-h-dvh flex-col bg-surface text-ink">
      <PublicHeader />

      <main className="flex-1">
        {/* 1. Architectural Isometric Hero */}
        <LedginoHero />

        {/* 2. Manifesto Aturan Kerja Agen */}
        <AgentPrinciplesSection />

        {/* 3. Alur Masalah (#masalah) */}
        <ProblemSection />

        {/* 4. Workbench Skenario Interaktif (#cara-kerja) */}
        <section
          id="cara-kerja"
          aria-labelledby="workbench-heading"
          className="border-t border-hairline bg-surface py-16 lg:py-24"
        >
          <div className="mx-auto max-w-[1440px] space-y-8 px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl space-y-3">
              <p className="inline-flex items-center gap-2 bg-ink px-2.5 py-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-white">
                <span
                  aria-hidden="true"
                  className="inline-block size-1.5 shrink-0 bg-[#38bdf8]"
                />
                <span>Cara Kerja</span>
              </p>
              <h2
                id="workbench-heading"
                className="font-display text-[clamp(1.75rem,3.2vw,2.65rem)] font-medium leading-[1.1] tracking-[-0.03em] text-ink"
              >
                Lihat cara Ledgino menyaring tiga skenario nyata.
              </h2>
              <p className="text-base leading-relaxed text-ink-muted">
                Pilih tab skenario untuk melihat perubahan sisa kuota, hasil
                pencocokan bank, dan keputusan yang disiapkan untuk pemilik.
              </p>
            </div>

            <ScenarioSimulator />
          </div>
        </section>

        {/* 5. Gerbang Keputusan (#alur-verifikasi) */}
        <VerificationGateSection />
      </main>

      {/* 6. Architectural Dark Footer (aligned to 1440px grid & PublicHeader emblem) */}
      <footer
        data-surface="dark"
        className="border-t border-white/10 bg-night text-on-night"
      >
        <div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-6 border-b border-white/10 pb-8">
            <div className="space-y-2">
              <Link
                to="/"
                className="inline-flex items-center gap-2.5 no-underline"
              >
                <span
                  aria-hidden="true"
                  className="inline-flex h-[26px] w-[32px] shrink-0 items-center justify-center gap-1 border border-white/15 bg-white/10 px-1.5"
                >
                  <span className="wayfarer-star size-3 bg-white" />
                  <span className="h-3.5 w-1 bg-[#38bdf8]" />
                </span>
                <span className="font-display text-[17px] font-medium tracking-[-0.02em] text-white">
                  Ledgino
                </span>
              </Link>
              <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-white/65">
                DATA SINTETIS DEMO · TECH LEAGUE 2026 · BUKU KAS REKONSILIASI PO
                KULINER
              </p>
            </div>

            <nav
              aria-label="Navigasi Footer"
              className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm font-medium text-white/80"
            >
              <a
                href="#masalah"
                className="inline-flex min-h-11 items-center transition-colors hover:text-white"
              >
                Masalah
              </a>
              <a
                href="#cara-kerja"
                className="inline-flex min-h-11 items-center transition-colors hover:text-white"
              >
                Cara Kerja
              </a>
              <a
                href="#alur-verifikasi"
                className="inline-flex min-h-11 items-center transition-colors hover:text-white"
              >
                Alur Verifikasi
              </a>
              <Link
                to="/preview"
                className="inline-flex min-h-11 items-center transition-colors hover:text-white"
              >
                Tinjauan
              </Link>
              <Link
                to="/login"
                className="inline-flex min-h-11 items-center gap-2 border border-white/20 bg-white/10 px-4 text-sm font-medium text-white transition-colors hover:bg-[#38bdf8] hover:text-ink"
              >
                <span>Masuk Demo</span>
                <ArrowRight className="size-3.5" strokeWidth={2} aria-hidden="true" />
              </Link>
            </nav>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-5 font-mono text-[10px] uppercase tracking-[0.1em] text-white/50">
            <span>SELURUH CONTOH TRANSAKSI BERSIFAT SINTETIS</span>
            <span>KEPUTUSAN AKHIR SELALU DI TANGAN PEMILIK</span>
          </div>
        </div>
      </footer>
    </div>
  )
}
