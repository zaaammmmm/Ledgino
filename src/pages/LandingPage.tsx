import { useEffect } from 'react'
import { AgentPrinciplesSection } from '../components/Landing/AgentPrinciplesSection'
import { ClosingCtaSection } from '../components/Landing/ClosingCtaSection'
import { LandingFooter } from '../components/Landing/LandingFooter'
import { LedginoHero } from '../components/Landing/hero/LedginoHero'
import { ProblemSection } from '../components/Landing/problem/ProblemSection'
import { VerificationGateSection } from '../components/Landing/VerificationGateSection'
import { CaraKerjaSection } from '../components/Landing/workflow/CaraKerjaSection'
import { PublicHeader } from '../components/PublicHeader'
import { useLenisScroll } from '../hooks/useLenisScroll'

export function LandingPage() {
  useLenisScroll()
  useEffect(() => {
    document.title = 'Ledgino | Buku Kas Rekonsiliasi & Kuota Pre-Order Kuliner'
    return () => {
      document.title = 'Ledgino'
    }
  }, [])

  return (
    <div className="landing-font-unified flex min-h-dvh flex-col bg-surface text-ink">
      <PublicHeader />

      <main className="flex-1">
        {/* 1. Architectural Isometric Hero */}
        <LedginoHero />

        {/* 2. Manifesto Aturan Kerja Agen */}
        <AgentPrinciplesSection />

        {/* 3. Alur Masalah (#masalah) */}
        <ProblemSection />

        {/* 4. Zig-Zag Alur 3 Skenario Nyata (#cara-kerja) */}
        <CaraKerjaSection />

        {/* 5. Gerbang Keputusan (#alur-verifikasi) */}
        <VerificationGateSection />

        {/* 6. Closing CTA Band (#coba-sekarang) */}
        <ClosingCtaSection />
      </main>

      {/* 7. Minimalist Editorial Footer + Oversized Wordmark */}
      <LandingFooter />
    </div>
  )
}
