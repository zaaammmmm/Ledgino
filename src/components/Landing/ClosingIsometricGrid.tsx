import { useLayoutEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

export interface ClosingDemoTile {
  id: string
  u: number
  v: number
  label: string
  sub: string
  category: string
  meta: string
  summary: string
  tone: 'safe' | 'risk' | 'wait' | 'info'
  top: string
  left: string
  right: string
  activeTop: string
  activeLeft: string
  activeRight: string
  ink: string
  activeInk: string
}

const OX = 280
const OY = 56
const UX = 56
const UY = 32.33
const UZ = 36
const STEP = 1.04
const SIZE = 0.94
const GRID_SPAN = 3 * STEP + SIZE
const TRAY_PAD = 0.18
const TRAY_H = 0.42
const TILE_H = 0.28

function project(u: number, v: number, z = 0): [number, number] {
  return [
    Math.round((OX + (u - v) * UX) * 10) / 10,
    Math.round((OY + (u + v) * UY - z * UZ) * 10) / 10,
  ]
}

function points(pts: Array<[number, number]>): string {
  return pts.map(([x, y]) => `${x},${y}`).join(' ')
}

interface ClosingIsometricGridProps {
  tiles: readonly ClosingDemoTile[]
  activeIndex: number
  onSelect: (index: number) => void
}

export function ClosingIsometricGrid({
  tiles,
  activeIndex,
  onSelect,
}: ClosingIsometricGridProps) {
  const wrapRef = useRef<HTMLDivElement | null>(null)

  // Subtle back-to-front 16-tile entrance wave on scroll (once: true; never blocks inner hover lift)
  useLayoutEffect(() => {
    const wrap = wrapRef.current
    if (!wrap) return

    const mm = gsap.matchMedia()
    mm.add(
      {
        all: '(min-width: 0px)',
        reduceMotion: '(prefers-reduced-motion: reduce)',
      },
      (context) => {
        const { reduceMotion } = context.conditions ?? {}
        if (reduceMotion) return

        const tileGroups = wrap.querySelectorAll('.cta-tile-enter')
        if (!tileGroups.length) return

        const tween = gsap.from(tileGroups, {
          y: 24,
          opacity: 0,
          duration: 0.92,
          stagger: 0.045,
          ease: 'expo.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: wrap,
            start: 'top 76%',
            once: true,
            invalidateOnRefresh: true,
          },
        })

        return () => {
          tween.kill()
        }
      },
      wrapRef,
    )

    return () => {
      mm.revert()
    }
  }, [])

  // Black isometric slab tray corners (slightly inset so strokeLinejoin="round" creates a smooth 9px clay bezel)
  const tu0 = -(TRAY_PAD - 0.06)
  const tv0 = -(TRAY_PAD - 0.06)
  const tu1 = GRID_SPAN + (TRAY_PAD - 0.06)
  const tv1 = GRID_SPAN + (TRAY_PAD - 0.06)

  const trayTop0 = project(tu0, tv0, TRAY_H)
  const trayTop1 = project(tu1, tv0, TRAY_H)
  const trayTop2 = project(tu1, tv1, TRAY_H)
  const trayTop3 = project(tu0, tv1, TRAY_H)

  const trayBot1 = project(tu1, tv0, 0)
  const trayBot2 = project(tu1, tv1, 0)
  const trayBot3 = project(tu0, tv1, 0)

  // Etched side-wall label anchors
  const [leftWallX, leftWallY] = project(tu0 + 0.34, tv1 + 0.08, TRAY_H * 0.32)
  const [rightWallX, rightWallY] = project(tu1 + 0.08, tv1 - 0.34, TRAY_H * 0.32)

  return (
    <div ref={wrapRef} className="relative w-full select-none">
      <svg
        viewBox="-6 14 572 368"
        className="mx-auto block h-auto w-full max-w-[560px] lg:max-w-none"
        role="group"
        aria-label="Grid isometrik interaktif 16 skenario buku kas demo Ledgino"
      >
        <defs>
          <filter
            id="cta-tray-shadow"
            filterUnits="userSpaceOnUse"
            x="-6"
            y="14"
            width="572"
            height="368"
          >
            <feDropShadow
              dx="0"
              dy="14"
              stdDeviation="11"
              floodColor="#0b1220"
              floodOpacity="0.24"
            />
          </filter>
        </defs>

        {/* === SOLID DARK ROUNDED ISOMETRIC SLAB TRAY === */}
        <g filter="url(#cta-tray-shadow)">
          <polygon
            points={points([trayTop3, trayTop2, trayBot2, trayBot3])}
            fill="#0b1220"
            stroke="#0b1220"
            strokeWidth="18"
            strokeLinejoin="round"
          />
          <polygon
            points={points([trayTop1, trayTop2, trayBot2, trayBot1])}
            fill="#1e293b"
            stroke="#1e293b"
            strokeWidth="18"
            strokeLinejoin="round"
          />
          <polygon
            points={points([trayTop0, trayTop1, trayTop2, trayTop3])}
            fill="#0f172a"
            stroke="#0f172a"
            strokeWidth="18"
            strokeLinejoin="round"
          />
        </g>

        {/* Etched side-wall typography */}
        <g transform={`matrix(0.866 0.5 0 1 ${leftWallX} ${leftWallY})`}>
          <text
            x="0"
            y="3.5"
            fill="#ffffff"
            fillOpacity="0.95"
            fontFamily="var(--font-head)"
            fontSize="9.2"
            fontWeight="700"
            letterSpacing="0.1em"
          >
            LEDGINO · BUKU KAS
          </text>
        </g>
        <g transform={`matrix(0.866 -0.5 0 1 ${rightWallX} ${rightWallY})`}>
          <text
            x="0"
            y="3.5"
            fill="#ffffff"
            fillOpacity="0.95"
            fontFamily="var(--font-head)"
            fontSize="9.2"
            fontWeight="700"
            letterSpacing="0.1em"
          >
            18 BOX · KLOTER PAGI
          </text>
        </g>

        {/* === 4x4 ROUNDED CLAY KEYCAP ISOMETRIC TILES === */}
        {tiles.map((tile, idx) => {
          const rawU0 = tile.u * STEP
          const rawV0 = tile.v * STEP
          const rawU1 = rawU0 + SIZE
          const rawV1 = rawV0 + SIZE
          // Slight inset keeps crisp dark gaps between rounded keycaps
          const pad = 0.065
          const u0 = rawU0 + pad
          const v0 = rawV0 + pad
          const u1 = rawU1 - pad
          const v1 = rawV1 - pad
          const isActive = idx === activeIndex
          const zBase = TRAY_H
          const zTop = zBase + TILE_H

          const t0 = project(u0, v0, zTop)
          const t1 = project(u1, v0, zTop)
          const t2 = project(u1, v1, zTop)
          const t3 = project(u0, v1, zTop)

          const b1 = project(u1, v0, zBase)
          const b2 = project(u1, v1, zBase)
          const b3 = project(u0, v1, zBase)

          // Full-cell stationary hit area for forgiving hover
          const ht0 = project(rawU0, rawV0, zTop)
          const ht1 = project(rawU1, rawV0, zTop)
          const ht3 = project(rawU0, rawV1, zTop)
          const hb1 = project(rawU1, rawV0, zBase)
          const hb2 = project(rawU1, rawV1, zBase)
          const hb3 = project(rawU0, rawV1, zBase)

          const [cx, cy] = project(rawU0 + SIZE / 2, rawV0 + SIZE / 2, zTop)
          const leftColor = isActive ? tile.activeLeft : tile.left
          const rightColor = isActive ? tile.activeRight : tile.right
          const topColor = isActive ? tile.activeTop : tile.top

          return (
            <g key={tile.id} className="cta-tile-enter">
              {/* Animated visual rounded keycap (pointer-events-none so lifting never causes hover jitter) */}
              <g
                className="pointer-events-none transition-transform duration-200 ease-out motion-reduce:transition-none"
                style={{
                  transform: isActive ? 'translateY(-7px)' : 'translateY(0px)',
                }}
              >
                <polygon
                  points={points([t3, t2, b2, b3])}
                  fill={leftColor}
                  stroke={leftColor}
                  strokeWidth="9"
                  strokeLinejoin="round"
                />
                <polygon
                  points={points([t1, t2, b2, b1])}
                  fill={rightColor}
                  stroke={rightColor}
                  strokeWidth="9"
                  strokeLinejoin="round"
                />
                <polygon
                  points={points([t0, t1, t2, t3])}
                  fill={topColor}
                  stroke={topColor}
                  strokeWidth="9"
                  strokeLinejoin="round"
                />
                <polyline
                  points={points([t3, t0, t1])}
                  fill="none"
                  stroke="#ffffff"
                  strokeOpacity={isActive ? 0.62 : 0.44}
                  strokeWidth="1"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                <g transform={`matrix(0.866 -0.5 0.866 0.5 ${cx} ${cy})`}>
                  <text
                    x="0"
                    y="-3"
                    textAnchor="middle"
                    fill={isActive ? tile.activeInk : tile.ink}
                    fontFamily="var(--font-head)"
                    fontSize="8.8"
                    fontWeight="700"
                    letterSpacing="0.06em"
                  >
                    {tile.label}
                  </text>
                  <text
                    x="0"
                    y="8.5"
                    textAnchor="middle"
                    fill={isActive ? tile.activeInk : tile.ink}
                    fillOpacity="0.78"
                    fontFamily="var(--font-body)"
                    fontSize="7.6"
                    fontWeight="600"
                    letterSpacing="0.04em"
                  >
                    {tile.sub}
                  </text>
                </g>
              </g>

              {/* Stationary hit target: selects tile for preview only, never navigates */}
              <polygon
                role="button"
                tabIndex={0}
                aria-label={`${tile.category}: ${tile.summary}`}
                aria-pressed={isActive}
                points={points([ht0, ht1, hb1, hb2, hb3, ht3])}
                fill="transparent"
                onMouseEnter={() => onSelect(idx)}
                onFocus={() => onSelect(idx)}
                onClick={() => onSelect(idx)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    onSelect(idx)
                  }
                }}
                className="cursor-pointer outline-none"
              />
            </g>
          )
        })}
      </svg>
    </div>
  )
}
