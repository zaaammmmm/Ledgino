import { useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { AgentPrinciplesSection } from '../components/Landing/AgentPrinciplesSection'
import { ClosingCtaSection } from '../components/Landing/ClosingCtaSection'
import { LandingFooter } from '../components/Landing/LandingFooter'
import { LedginoHero } from '../components/Landing/hero/LedginoHero'
import { ProblemSection } from '../components/Landing/problem/ProblemSection'
import { VerificationGateSection } from '../components/Landing/VerificationGateSection'
import { CaraKerjaSection } from '../components/Landing/workflow/CaraKerjaSection'
import { PublicHeader } from '../components/PublicHeader'
import { scrollToSection, useLenisScroll } from '../hooks/useLenisScroll'

export function LandingPage() {
  const location = useLocation()
  const navigate = useNavigate()

  useLenisScroll()

  useEffect(() => {
    document.title = 'Ledgino | Buku Kas Rekonsiliasi & Kuota Pre-Order Kuliner'
    return () => {
      document.title = 'Ledgino'
    }
  }, [])

  // Handle cross-route section jumps (e.g., from /login) without keeping #hash in URL
  useEffect(() => {
    const state = location.state as { scrollTo?: string } | null
    const targetId = state?.scrollTo || (location.hash ? location.hash.slice(1) : '')
    if (!targetId) return

    const rafId = window.requestAnimationFrame(() => {
      scrollToSection(targetId)
      navigate('/', { replace: true, state: null })
    })
    return () => window.cancelAnimationFrame(rafId)
  }, [location.hash, location.state, navigate])

  return (
    <div className="landing-font-unified flex min-h-dvh flex-col bg-canvas text-ink">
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
