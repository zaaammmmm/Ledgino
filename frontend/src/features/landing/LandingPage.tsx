import { useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { PublicHeader } from '@/components/PublicHeader'
import { scrollToSection, useLenisScroll } from '@/hooks/useLenisScroll'
import { AgentPrinciplesSection } from './AgentPrinciplesSection'
import { ClosingCtaSection } from './closing/ClosingCtaSection'
import { LandingFooter } from './LandingFooter'
import { LedginoHero } from './hero/LedginoHero'
import { ProblemSection } from './problem/ProblemSection'
import { VerificationGateSection } from './verification/VerificationGateSection'
import { CaraKerjaSection } from './workflow/CaraKerjaSection'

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
        <LedginoHero />
        <AgentPrinciplesSection />
        <ProblemSection />
        <CaraKerjaSection />
        <VerificationGateSection />
        <ClosingCtaSection />
      </main>

      <LandingFooter />
    </div>
  )
}
