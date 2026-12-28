import { useEffect, useRef } from 'react'
import { driveSection, easeOutCubic, range } from '../../lib/scrollEngine'

const PRINCIPLE_SENTENCES = [
  'Setiap bukti transfer dicocokkan ke mutasi bank sebelum menyentuh kuota dapur.',
  'Tiap langkah agen tercatat di jejak audit untuk persetujuan pemilik.',
  'Tanpa mutasi masuk yang cocok, pesanan ditahan dan stok tidak terpotong.',
] as const

export function AgentPrinciplesSection() {
  const sectionRef = useRef<HTMLElement | null>(null)
  const sentenceRefs = useRef<Array<HTMLSpanElement | null>>([])

  // Scrolltide rAF loop: illuminate each rule sequentially as the reader scrolls through.
  // Floor opacity 0.62 on #0f172a over #ffffff keeps >5.5:1 contrast even before focus.
  useEffect(() => {
    const el = sectionRef.current
    if (!el) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    return driveSection(
      el,
      (_p, rect, vh) => {
        const progress = range(vh * 0.85 - rect.top, 0, Math.max(1, rect.height + vh * 0.25))
        const spans = sentenceRefs.current
        for (let i = 0; i < spans.length; i++) {
          const span = spans[i]
          if (!span) continue
          const start = i * 0.22
          const t = easeOutCubic(range(progress, start, start + 0.32))
          span.style.opacity = (0.62 + t * 0.38).toFixed(3)
        }
      },
      0,
    )
  }, [])

  return (
    <section
      ref={sectionRef}
      id="prinsip-agen"
      aria-labelledby="prinsip-agen-label"
      className="bg-surface py-10 lg:py-14"
    >
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        <div className="max-w-[44rem] lg:max-w-[64rem]">
          <p
            id="prinsip-agen-label"
            className="inline-flex items-center gap-2 bg-ink px-2.5 py-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-white"
          >
            <span
              aria-hidden="true"
              className="inline-block size-1.5 shrink-0 bg-[#38bdf8]"
            />
            <span>Cara Agen Ledgino Bekerja</span>
          </p>

          <p className="mt-4 font-display text-[clamp(1.45rem,2.6vw,2.25rem)] font-normal leading-[1.24] tracking-[-0.025em] text-ink">
            {PRINCIPLE_SENTENCES.map((sentence, idx) => (
              <span
                key={idx}
                ref={(el) => {
                  sentenceRefs.current[idx] = el
                }}
              >
                {sentence}
                {idx < PRINCIPLE_SENTENCES.length - 1 ? ' ' : ''}
              </span>
            ))}
          </p>
        </div>
      </div>
    </section>
  )
}
