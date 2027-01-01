import {
  Suspense,
  lazy,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { PublicHeader } from '@/components/PublicHeader'
import {
  ENSURE_LANDING_SECTIONS_EVENT,
  scrollToSection,
  useLenisScroll,
} from '@/hooks/useLenisScroll'
import { AgentPrinciplesSection } from './AgentPrinciplesSection'
import { LedginoHero } from './hero/LedginoHero'

const ProblemSection = lazy(() =>
  import('./problem/ProblemSection').then((m) => ({
    default: m.ProblemSection,
  })),
)
const CaraKerjaSection = lazy(() =>
  import('./workflow/CaraKerjaSection').then((m) => ({
    default: m.CaraKerjaSection,
  })),
)
const VerificationGateSection = lazy(() =>
  import('./verification/VerificationGateSection').then((m) => ({
    default: m.VerificationGateSection,
  })),
)
const ClosingCtaSection = lazy(() =>
  import('./closing/ClosingCtaSection').then((m) => ({
    default: m.ClosingCtaSection,
  })),
)
const LandingFooter = lazy(() =>
  import('./LandingFooter').then((m) => ({ default: m.LandingFooter })),
)

interface DeferredSectionProps {
  children: ReactNode
  minHeightClass: string
  className?: string
  forceMounted: boolean
}

function DeferredSection({
  children,
  minHeightClass,
  className,
  forceMounted,
}: DeferredSectionProps) {
  const hostRef = useRef<HTMLDivElement | null>(null)
  const [mounted, setMounted] = useState(forceMounted)
  const isMounted = mounted || forceMounted

  useEffect(() => {
    if (isMounted) return
    const el = hostRef.current
    if (!el) return

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setMounted(true)
          observer.disconnect()
        }
      },
      { rootMargin: '180px 0px' },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [isMounted])

  return (
    <div ref={hostRef} className={className}>
      {isMounted ? (
        <Suspense
          fallback={<div className={minHeightClass} aria-hidden="true" />}
        >
          {children}
        </Suspense>
      ) : (
        <div className={minHeightClass} aria-hidden="true" />
      )}
    </div>
  )
}

export function LandingPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const [forceMountAll, setForceMountAll] = useState(() => {
    const state = location.state as { scrollTo?: string } | null
    return Boolean(state?.scrollTo || location.hash)
  })

  useLenisScroll()

  useEffect(() => {
    const onEnsure = () => setForceMountAll(true)
    window.addEventListener(ENSURE_LANDING_SECTIONS_EVENT, onEnsure)
    return () =>
      window.removeEventListener(ENSURE_LANDING_SECTIONS_EVENT, onEnsure)
  }, [])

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
        <DeferredSection
          minHeightClass="min-h-[760px]"
          forceMounted={forceMountAll}
        >
          <ProblemSection />
        </DeferredSection>
        <DeferredSection
          minHeightClass="min-h-[760px]"
          forceMounted={forceMountAll}
        >
          <CaraKerjaSection />
        </DeferredSection>
        <DeferredSection
          minHeightClass="min-h-[720px]"
          className="cv-below-fold"
          forceMounted={forceMountAll}
        >
          <VerificationGateSection />
        </DeferredSection>
        <DeferredSection
          minHeightClass="min-h-[680px]"
          className="cv-below-fold"
          forceMounted={forceMountAll}
        >
          <ClosingCtaSection />
        </DeferredSection>
      </main>

      <DeferredSection
        minHeightClass="min-h-[380px]"
        className="cv-below-fold"
        forceMounted={forceMountAll}
      >
        <LandingFooter />
      </DeferredSection>
    </div>
  )
}
