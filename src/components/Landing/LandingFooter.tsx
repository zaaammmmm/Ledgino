import { useLayoutEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useSectionReveal } from '../../hooks/useSectionReveal'

gsap.registerPlugin(ScrollTrigger)

const FOOTER_COLUMNS = [
  {
    title: 'Navigasi',
    barClass: 'bg-[#bae6fd] text-[#082f49]',
    links: [
      { label: 'Masalah Lapangan', href: '#masalah', type: 'anchor' as const },
      { label: 'Cara Kerja', href: '#cara-kerja', type: 'anchor' as const },
      { label: 'Alur Verifikasi', href: '#alur-verifikasi', type: 'anchor' as const },
    ],
  },
  {
    title: 'Produk',
    barClass: 'bg-[#a7f3d0] text-[#064e3b]',
    links: [
      { label: 'Daftar Akun', href: '/login', type: 'route' as const },
      { label: 'Prinsip Agen', href: '#prinsip-agen', type: 'anchor' as const },
      { label: 'Uji Buku Kas', href: '#coba-sekarang', type: 'anchor' as const },
    ],
  },
  {
    title: 'Rujukan',
    barClass: 'bg-[#fde68a] text-[#451a03]',
    links: [
      { label: 'IASC · OJK', href: 'https://iasc.ojk.go.id/', type: 'external' as const },
      { label: 'Bank Indonesia', href: 'https://www.bi.go.id/', type: 'external' as const },
      { label: 'ASPI Indonesia', href: 'https://www.aspi-indonesia.or.id/', type: 'external' as const },
    ],
  },
] as const

export function LandingFooter() {
  const footerRef = useRef<HTMLElement | null>(null)
  const wordmarkRef = useRef<HTMLDivElement | null>(null)

  useSectionReveal(footerRef, { start: 'top 80%', stagger: 0.11 })

  // Oversized Ledgino wordmark rises smoothly from the bottom edge once in view
  useLayoutEffect(() => {
    const wordmark = wordmarkRef.current
    if (!wordmark) return

    const mm = gsap.matchMedia()
    mm.add(
      {
        all: '(min-width: 0px)',
        reduceMotion: '(prefers-reduced-motion: reduce)',
      },
      (context) => {
        const { reduceMotion } = context.conditions ?? {}
        if (reduceMotion) return

        const svg = wordmark.querySelector('svg')
        if (!svg) return

        const tween = gsap.from(svg, {
          yPercent: 45,
          autoAlpha: 0,
          duration: 1.25,
          ease: 'expo.out',
          clearProps: 'transform,opacity,visibility',
          scrollTrigger: {
            trigger: wordmark,
            start: 'top 92%',
            once: true,
            invalidateOnRefresh: true,
          },
        })

        return () => {
          tween.kill()
        }
      },
      wordmarkRef,
    )

    return () => {
      mm.revert()
    }
  }, [])

  return (
    <footer
      ref={footerRef}
      data-surface="dark"
      className="overflow-hidden border-t border-white/10 bg-night text-on-night"
    >
      <div className="mx-auto max-w-[1440px] px-4 pt-14 sm:px-6 lg:px-8 lg:pt-16">
        {/* Top editorial grid: brand summary left + 3 minimalist link columns right */}
        <div className="grid grid-cols-1 gap-10 pb-12 lg:grid-cols-12 lg:gap-12">
          <div data-reveal className="space-y-4 lg:col-span-4">
            <Link
              to="/"
              aria-label="Ledgino — Kembali ke atas"
              className="inline-flex items-center gap-2.5 no-underline"
            >
              <span
                aria-hidden="true"
                className="inline-flex h-[28px] w-[34px] shrink-0 items-center justify-center gap-1 border border-white/15 bg-white/10 px-1.5"
              >
                <span className="wayfarer-star size-3 bg-white" />
                <span className="h-3.5 w-1 bg-[#38bdf8]" />
              </span>
              <span className="font-display text-lg font-medium tracking-[-0.02em] text-white">
                Ledgino
              </span>
            </Link>

            <p className="max-w-[34ch] text-sm leading-relaxed text-white/65">
              Buku kas rekonsiliasi bukti transfer dan penjaga kuota dapur untuk
              usaha pre-order kuliner.
            </p>
          </div>

          <nav
            aria-label="Navigasi Footer"
            className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-8"
          >
            {FOOTER_COLUMNS.map((col) => (
              <div key={col.title} data-reveal className="space-y-3">
                <p
                  className={`px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.1em] ${col.barClass}`}
                >
                  {col.title}
                </p>

                <ul className="space-y-1 text-sm text-white/80">
                  {col.links.map((item) => (
                    <li key={item.label}>
                      {item.type === 'route' ? (
                        <Link
                          to={item.href}
                          className="inline-flex min-h-9 items-center transition-colors hover:text-white"
                        >
                          {item.label}
                        </Link>
                      ) : item.type === 'external' ? (
                        <a
                          href={item.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-9 items-center transition-colors hover:text-white"
                        >
                          {item.label}
                        </a>
                      ) : (
                        <a
                          href={item.href}
                          className="inline-flex min-h-9 items-center transition-colors hover:text-white"
                        >
                          {item.label}
                        </a>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        {/* Hairline meta strip */}
        <div
          data-reveal
          className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 py-5 text-xs text-white/55"
        >
          <span className="font-medium text-[#7dd3fc]">
            Keputusan akhir selalu di tangan pemilik
          </span>
          <span>© 2026 Ledgino</span>
        </div>

        {/* Oversized cropped full-width Ledgino wordmark flush to bottom edge */}
        <div
          ref={wordmarkRef}
          aria-hidden="true"
          className="overflow-hidden select-none pt-4 sm:pt-6"
        >
          <svg
            viewBox="0 0 960 164"
            className="block h-auto w-full"
            preserveAspectRatio="xMidYMax slice"
          >
            <text
              x="480"
              y="198"
              textAnchor="middle"
              fill="#38bdf8"
              fontFamily="var(--font-head)"
              fontSize="252"
              fontWeight="700"
              letterSpacing="-11"
            >
              Ledgino
            </text>
          </svg>
        </div>
      </div>
    </footer>
  )
}
