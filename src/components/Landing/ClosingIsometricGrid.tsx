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

  // Black isometric slab tray corners
  const tu0 = -TRAY_PAD
  const tv0 = -TRAY_PAD
  const tu1 = GRID_SPAN + TRAY_PAD
  const tv1 = GRID_SPAN + TRAY_PAD

  const trayTop0 = project(tu0, tv0, TRAY_H)
  const trayTop1 = project(tu1, tv0, TRAY_H)
  const trayTop2 = project(tu1, tv1, TRAY_H)
  const trayTop3 = project(tu0, tv1, TRAY_H)

  const trayBot1 = project(tu1, tv0, 0)
  const trayBot2 = project(tu1, tv1, 0)
  const trayBot3 = project(tu0, tv1, 0)

  // Etched side-wall label anchors
  const [leftWallX, leftWallY] = project(tu0 + 0.35, tv1, TRAY_H * 0.42)
  const [rightWallX, rightWallY] = project(tu1, tv1 - 0.35, TRAY_H * 0.42)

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

        {/* === SOLID DARK ISOMETRIC SLAB TRAY === */}
        <g filter="url(#cta-tray-shadow)">
          <polygon
            points={points([trayTop3, trayTop2, trayBot2, trayBot3])}
            fill="#0b1220"
          />
          <polygon
            points={points([trayTop1, trayTop2, trayBot2, trayBot1])}
            fill="#1e293b"
          />
          <polygon
            points={points([trayTop0, trayTop1, trayTop2, trayTop3])}
            fill="#0f172a"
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

        {/* === 4x4 TIGHTLY-PACKED INTERACTIVE ISOMETRIC TILES === */}
        {tiles.map((tile, idx) => {
          const u0 = tile.u * STEP
          const v0 = tile.v * STEP
          const u1 = u0 + SIZE
          const v1 = v0 + SIZE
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

          const [cx, cy] = project(u0 + SIZE / 2, v0 + SIZE / 2, zTop)

          return (
            <g key={tile.id} className="cta-tile-enter">
              {/* Animated visual cube (pointer-events-none so lifting never causes hover jitter) */}
              <g
                className="pointer-events-none transition-transform duration-200 ease-out motion-reduce:transition-none"
                style={{
                  transform: isActive ? 'translateY(-7px)' : 'translateY(0px)',
                }}
              >
                <polygon
                  points={points([t3, t2, b2, b3])}
                  fill={isActive ? tile.activeLeft : tile.left}
                />
                <polygon
                  points={points([t1, t2, b2, b1])}
                  fill={isActive ? tile.activeRight : tile.right}
                />
                <polygon
                  points={points([t0, t1, t2, t3])}
                  fill={isActive ? tile.activeTop : tile.top}
                />
                <polyline
                  points={points([t3, t0, t1])}
                  fill="none"
                  stroke="#ffffff"
                  strokeOpacity={isActive ? 0.65 : 0.45}
                  strokeWidth="0.9"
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
                points={points([t0, t1, b1, b2, b3, t3])}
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
