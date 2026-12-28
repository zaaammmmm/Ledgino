import { useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { ArrowRight, Pause, Play } from 'lucide-react'
import { Link } from 'react-router-dom'
import { clamp, driveSection, easeOutCubic, range } from '../../lib/scrollEngine'

interface StageNode {
  id: string
  num: string
  title: string
  subLines: string[]
  targetHash: string
  briefIndex: number
  u0: number
  u1: number
  v0: number
  v1: number
  h: number
  palette: {
    top: string
    left: string
    right: string
    topGrad: [string, string]
    leftGrad: [string, string]
    rightGrad: [string, string]
    rimLight: string
    pad: string
    padStroke: string
    inkTop: string
    inkSide: string
    cellFill: string
    cellLit: string
  }
  variant: 'receipt' | 'ledger' | 'gate' | 'quota' | 'decision'
}

interface HeroBrief {
  tag: string
  code: string
  slot: string
  tone: 'risk' | 'safe' | 'wait' | 'info'
  claimAmount: string
  claimDetail: string
  bankResult: string
  bankDetail: string
  verdict: string
  stageIndex: number
}

const STAGE_NODES: StageNode[] = [
  {
    id: 'struk',
    num: '01',
    title: 'Struk',
    subLines: ['FOTO BAYAR', 'BACA NOMINAL'],
    targetHash: '#masalah',
    briefIndex: 0,
    u0: 0,
    u1: 2.9,
    v0: 0,
    v1: 2.5,
    h: 1.5,
    palette: {
      top: '#ffffff',
      left: '#dde5ee',
      right: '#b8c6d6',
      topGrad: ['#ffffff', '#eef3f8'],
      leftGrad: ['#e6edf5', '#c5d1df'],
      rightGrad: ['#becbd9', '#99aabe'],
      rimLight: 'rgba(255, 255, 255, 0.92)',
      pad: 'rgba(15, 23, 42, 0.045)',
      padStroke: 'rgba(15, 23, 42, 0.1)',
      inkTop: '#0f172a',
      inkSide: '#334155',
      cellFill: '#94a3b8',
      cellLit: '#0284c7',
    },
    variant: 'receipt',
  },
  {
    id: 'mutasi',
    num: '02',
    title: 'Mutasi',
    subLines: ['CEK UANG MASUK', 'COCOKKAN BANK'],
    targetHash: '#cara-kerja',
    briefIndex: 1,
    u0: 0,
    u1: 3.2,
    v0: -4.8,
    v1: -2.1,
    h: 2.3,
    palette: {
      top: '#38bdf8',
      left: '#0369a1',
      right: '#075985',
      topGrad: ['#67d1fb', '#1ba0df'],
      leftGrad: ['#0b76b4', '#054c78'],
      rightGrad: ['#075585', '#033556'],
      rimLight: 'rgba(224, 242, 254, 0.72)',
      pad: 'rgba(3, 105, 161, 0.09)',
      padStroke: 'rgba(3, 105, 161, 0.18)',
      inkTop: '#082032',
      inkSide: '#e0f2fe',
      cellFill: '#7dd3fc',
      cellLit: '#ffffff',
    },
    variant: 'ledger',
  },
  {
    id: 'risiko',
    num: '03',
    title: 'Risiko',
    subLines: ['TAHAN SELISIH', 'CEGAH GANDA'],
    targetHash: '#alur-verifikasi',
    briefIndex: 0,
    u0: 4.9,
    u1: 8.2,
    v0: -4.2,
    v1: -1.6,
    h: 1.5,
    palette: {
      top: '#fcd34d',
      left: '#d97706',
      right: '#92400e',
      topGrad: ['#fde077', '#f0b62a'],
      leftGrad: ['#de870e', '#a95b05'],
      rightGrad: ['#a35607', '#713803'],
      rimLight: 'rgba(255, 251, 235, 0.78)',
      pad: 'rgba(217, 119, 6, 0.09)',
      padStroke: 'rgba(217, 119, 6, 0.2)',
      inkTop: '#1c1917',
      inkSide: '#fffbeb',
      cellFill: '#fde68a',
      cellLit: '#ef4444',
    },
    variant: 'gate',
  },
  {
    id: 'kuota',
    num: '04',
    title: 'Kuota Dapur',
    subLines: ['STOK 18 BOX', 'KUNCI PORSI'],
    targetHash: '#cara-kerja',
    briefIndex: 2,
    u0: 4.8,
    u1: 9.0,
    v0: -10.0,
    v1: -6.3,
    h: 2.9,
    palette: {
      top: '#4ade80',
      left: '#15803d',
      right: '#166534',
      topGrad: ['#5cd991', '#27b368'],
      leftGrad: ['#1c8d4c', '#116031'],
      rightGrad: ['#146b38', '#0a4422'],
      rimLight: 'rgba(240, 253, 244, 0.68)',
      pad: 'rgba(22, 101, 52, 0.09)',
      padStroke: 'rgba(22, 101, 52, 0.18)',
      inkTop: '#052e16',
      inkSide: '#f0fdf4',
      cellFill: '#86efac',
      cellLit: '#dcfce7',
    },
    variant: 'quota',
  },
  {
    id: 'keputusan',
    num: '05',
    title: 'Keputusan',
    subLines: ['SETUJUI CEPAT', 'ATAU TINJAU'],
    targetHash: '#alur-verifikasi',
    briefIndex: 3,
    u0: 10.6,
    u1: 13.4,
    v0: -9.5,
    v1: -6.3,
    h: 1.8,
    palette: {
      top: '#334155',
      left: '#1e293b',
      right: '#0b1220',
      topGrad: ['#475569', '#253244'],
      leftGrad: ['#233042', '#101826'],
      rightGrad: ['#141d2c', '#060a12'],
      rimLight: 'rgba(226, 232, 240, 0.35)',
      pad: 'rgba(15, 23, 42, 0.08)',
      padStroke: 'rgba(15, 23, 42, 0.16)',
      inkTop: '#f8fafc',
      inkSide: '#cbd5e1',
      cellFill: '#475569',
      cellLit: '#38bdf8',
    },
    variant: 'decision',
  },
]

const HERO_BRIEFS: HeroBrief[] = [
  {
    tag: 'SELISIH MUTASI',
    code: 'TRF-2027-FAKE01',
    slot: 'SABTU_PAGI',
    tone: 'risk',
    claimAmount: 'Rp 350.000',
    claimDetail: '8 box · Kebuli Ayam',
    bankResult: 'Tidak ditemukan',
    bankDetail: '0 mutasi kredit cocok',
    verdict: 'Ditahan 1-per-1 · Kuota sah aman',
    stageIndex: 2,
  },
  {
    tag: 'COCOK BANK',
    code: 'TRF-2027-OK12',
    slot: 'SABTU_PAGI',
    tone: 'safe',
    claimAmount: 'Rp 270.000',
    claimDetail: '6 box · Kebuli Ayam',
    bankResult: 'Rp 270.000',
    bankDetail: 'Kredit masuk cocok',
    verdict: 'Siap setuju batch · 17/18 box',
    stageIndex: 1,
  },
  {
    tag: 'KUOTA PENUH',
    code: 'TRF-2027-VALID09',
    slot: 'MINGGU_PAGI',
    tone: 'info',
    claimAmount: 'Rp 225.000',
    claimDetail: '20 box valid / stok 15',
    bankResult: 'Rp 225.000',
    bankDetail: 'Slot utama penuh',
    verdict: 'Usul geser 5 box ke MINGGU_SORE',
    stageIndex: 3,
  },
  {
    tag: 'KLAIM GANDA',
    code: 'TRF-2027-DUP03',
    slot: 'KLOTER PO',
    tone: 'wait',
    claimAmount: 'Rp 210.000',
    claimDetail: '5 box · nomor ke-2',
    bankResult: 'Sudah diklaim',
    bankDetail: '1 mutasi, 2 pengirim',
    verdict: 'Klaim ke-2 ditahan · Bundel IASC',
    stageIndex: 4,
  },
]

// Isometric projection constants (30° exact, positioned right of left-column cutouts)
const OX = 515
const OY = 370
const UX = 36
const UY = 20.8
const UZ = 32

function iso(u: number, v: number, z = 0): [number, number] {
  return [
    Math.round((OX + (u - v) * UX) * 10) / 10,
    Math.round((OY + (u + v) * UY - z * UZ) * 10) / 10,
  ]
}

function poly(pts: Array<[number, number]>) {
  return pts.map(([x, y]) => `${x},${y}`).join(' ')
}

function makeFloorGridLines() {
  const lines: Array<{ x1: number; y1: number; x2: number; y2: number }> = []
  for (let u = -2; u <= 16; u += 1.5) {
    const [x1, y1] = iso(u, -13, 0)
    const [x2, y2] = iso(u, 6, 0)
    lines.push({ x1, y1, x2, y2 })
  }
  for (let v = -13; v <= 6; v += 1.5) {
    const [x1, y1] = iso(-2, v, 0)
    const [x2, y2] = iso(16, v, 0)
    lines.push({ x1, y1, x2, y2 })
  }
  return lines
}

const FLOOR_GRID = makeFloorGridLines()

// Continuous unbroken conveyor polyline through all 5 station interiors
// (prevents visual disconnection when any block lifts -9px on hover)
const RAIL_POINTS = [
  iso(1.45, 1.25, 0.06),
  iso(1.45, -3.1, 0.06),
  iso(6.55, -3.1, 0.06),
  iso(6.55, -7.8, 0.06),
  iso(12.0, -7.8, 0.06),
]

const RAIL_FULL_PATH = `M ${RAIL_POINTS.map(([x, y]) => `${x} ${y}`).join(' L ')}`

// 4 scroll-drawn trace legs + multi-cube conveyor streams (3 staggered cubes per leg = 12 active cubes)
const TRACK_SEGMENTS = [
  {
    from: RAIL_POINTS[0],
    to: RAIL_POINTS[1],
    flowFrom: iso(1.45, 0.15, 0.1),
    flowTo: iso(1.45, -2.25, 0.1),
    cubeTop: '#ffffff',
    cubeLeft: '#cbd5e1',
    cubeRight: '#94a3b8',
  },
  {
    from: RAIL_POINTS[1],
    to: RAIL_POINTS[2],
    flowFrom: iso(3.05, -3.1, 0.1),
    flowTo: iso(5.05, -3.1, 0.1),
    cubeTop: '#7dd3fc',
    cubeLeft: '#0284c7',
    cubeRight: '#0369a1',
  },
  {
    from: RAIL_POINTS[2],
    to: RAIL_POINTS[3],
    flowFrom: iso(6.55, -4.05, 0.1),
    flowTo: iso(6.55, -6.45, 0.1),
    cubeTop: '#fde68a',
    cubeLeft: '#d97706',
    cubeRight: '#92400e',
  },
  {
    from: RAIL_POINTS[3],
    to: RAIL_POINTS[4],
    flowFrom: iso(8.85, -7.8, 0.1),
    flowTo: iso(10.75, -7.8, 0.1),
    cubeTop: '#86efac',
    cubeLeft: '#16a34a',
    cubeRight: '#166534',
  },
]

interface FloorCube {
  u: number
  v: number
  size: number
  h: number
  top: string
  left: string
  right: string
  delay: number
}

// True 3D isometric intake treadmill slab feeding into 01 Struk (u: 1.8..6.75, v: 1.46..2.16, h: 0.14)
const BELT_U0 = 1.8
const BELT_U1 = 6.75
const BELT_V0 = 1.46
const BELT_V1 = 2.16
const BELT_H = 0.14
const BELT_SLAT_US = [3.15, 3.55, 3.95, 4.35, 4.75, 5.15, 5.55, 5.95, 6.35]

// 5 staggered receipt cubes riding on top of the 3D belt (z = BELT_H) straight into 01 Struk
const INTAKE_START_U = 6.02
const INTAKE_END_U = 2.35
const INTAKE_V = 1.55
const INTAKE_SIZE = 0.52
const INTAKE_H = 0.45
const INTAKE_FLOW_DX = Math.round((INTAKE_END_U - INTAKE_START_U) * UX * 10) / 10
const INTAKE_FLOW_DY = Math.round((INTAKE_END_U - INTAKE_START_U) * UY * 10) / 10

const INTAKE_CUBES = [
  { top: '#ffffff', left: '#cbd5e1', right: '#94a3b8', delay: 0 },
  { top: '#e0f2fe', left: '#7dd3fc', right: '#0284c7', delay: -0.9 },
  { top: '#ffffff', left: '#cbd5e1', right: '#94a3b8', delay: -1.8 },
  { top: '#fef3c7', left: '#fbbf24', right: '#b45309', delay: -2.7 },
  { top: '#e0f2fe', left: '#7dd3fc', right: '#0284c7', delay: -3.6 },
]

// Exact 3D portal occlusion clipPath aligned with 01 Struk's right-front wall (u = 2.9, v = 1.53..2.09)
const PORTAL_L_BOT = iso(2.9, 2.09, BELT_H)
const PORTAL_L_TOP = iso(2.9, 2.09, BELT_H + 0.56)
const PORTAL_R_TOP = iso(2.9, 1.53, BELT_H + 0.56)
const PORTAL_R_BOT = iso(2.9, 1.53, BELT_H)

// Grounded auxiliary isometric cube stacks (no endless bounce; separated cleanly from block walls)
const FLOOR_CUBES: FloorCube[] = [
  // Mini bank-statement stacks cleanly behind 02 Mutasi (3 cubes, spaced cleanly)
  { u: 0.4, v: -7.1, size: 0.54, h: 0.5, top: '#bae6fd', left: '#0284c7', right: '#075985', delay: 0 },
  { u: 1.35, v: -7.1, size: 0.54, h: 0.85, top: '#7dd3fc', left: '#0369a1', right: '#0c4a6e', delay: 0 },
  { u: 2.3, v: -7.1, size: 0.54, h: 0.42, top: '#e0f2fe', left: '#38bdf8', right: '#0284c7', delay: 0 },

  // Kitchen quota box stacks cleanly left-above 04 Kuota Dapur (2 separated stacks, zero corner overlap)
  { u: 1.35, v: -10.35, size: 0.58, h: 0.66, top: '#86efac', left: '#16a34a', right: '#166534', delay: 0 },
  { u: 2.35, v: -10.35, size: 0.58, h: 0.66, top: '#4ade80', left: '#15803d', right: '#14532d', delay: 0 },

  // Outgoing decision cubes cleanly above 05 Keputusan (4 spaced cubes: 3 verified + 1 held review)
  { u: 10.2, v: -11.4, size: 0.5, h: 0.48, top: '#475569', left: '#1e293b', right: '#0b1220', delay: 0 },
  { u: 11.05, v: -11.4, size: 0.5, h: 0.48, top: '#38bdf8', left: '#0369a1', right: '#0c4a6e', delay: 0 },
  { u: 11.9, v: -11.4, size: 0.5, h: 0.48, top: '#475569', left: '#1e293b', right: '#0b1220', delay: 0 },
  { u: 12.75, v: -11.4, size: 0.5, h: 0.48, top: '#fcd34d', left: '#d97706', right: '#92400e', delay: 0 },
]

// Painter's algorithm draw order: back (lowest u+v) -> front (highest u+v)
const DRAW_ORDER = [1, 3, 0, 2, 4]

const TONE_BADGE: Record<HeroBrief['tone'], string> = {
  risk: 'border-risk-border bg-risk-bg text-risk',
  safe: 'border-safe-border bg-safe-bg text-safe',
  wait: 'border-wait-border bg-wait-bg text-wait',
  info: 'border-info-border bg-info-bg text-info',
}

const TONE_TEXT: Record<HeroBrief['tone'], string> = {
  risk: 'text-risk',
  safe: 'text-safe',
  wait: 'text-wait',
  info: 'text-info',
}

const TONE_DOT: Record<HeroBrief['tone'], string> = {
  risk: 'bg-risk',
  safe: 'bg-safe',
  wait: 'bg-wait',
  info: 'bg-info',
}

export function LedginoHero() {
  const [briefIndex, setBriefIndex] = useState(0)
  const [isPaused, setIsPaused] = useState(false)
  const [isCardHovered, setIsCardHovered] = useState(false)
  const [hoveredStage, setHoveredStage] = useState<number | null>(null)
  const [scrollStage, setScrollStage] = useState<number | null>(null)

  const sectionRef = useRef<HTMLElement | null>(null)
  const sceneWrapRef = useRef<HTMLDivElement | null>(null)
  const traceRefs = useRef<Array<SVGPathElement | null>>([])

  const tickerPaused = isPaused || isCardHovered

  // Auto-advance ledger slip every 7s; pauses on hover, manual toggle, or reduced motion
  useEffect(() => {
    if (tickerPaused) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timer = window.setInterval(() => {
      setBriefIndex((prev) => (prev + 1) % HERO_BRIEFS.length)
    }, 7000)
    return () => window.clearInterval(timer)
  }, [briefIndex, tickerPaused])

  // Scrolltide single rAF scroll moment:
  // 0.00-0.88  audit trace inks across the 4 isometric conveyor legs & advances telemetry readout
  // 0.00-1.00  subtle vertical parallax lift on the isometric scene
  useEffect(() => {
    const el = sectionRef.current
    if (!el) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let lastDiscrete: number | null = null

    return driveSection(el, (p) => {
      const legs = traceRefs.current
      const u = range(p, 0.02, 0.86) * legs.length
      for (let i = 0; i < legs.length; i++) {
        const path = legs[i]
        if (!path) continue
        const k = easeOutCubic(clamp(u - i))
        path.style.strokeDashoffset = String(1 - k)
      }

      if (sceneWrapRef.current && !reduced) {
        sceneWrapRef.current.style.transform = `translate3d(0, ${(-p * 18).toFixed(2)}px, 0)`
      }

      // Keep all 5 stations grounded at scrollY = 0; activate stage highlight only once scrolling starts
      const stageIdx =
        p > 0.04
          ? clamp(Math.floor(range(p, 0.04, 0.9) * STAGE_NODES.length), 0, STAGE_NODES.length - 1)
          : null

      if (stageIdx !== lastDiscrete) {
        lastDiscrete = stageIdx
        setScrollStage(stageIdx)
      }
    })
  }, [])

  const activeBrief = HERO_BRIEFS[briefIndex]
  const activeHighlight = hoveredStage ?? scrollStage

  function handleNodeClick(node: StageNode) {
    setBriefIndex(node.briefIndex)
    const target = document.querySelector(node.targetHash)
    target?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <section
      ref={sectionRef}
      aria-labelledby="hero-title"
      className="bg-surface pt-6 lg:pt-8"
    >
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        {/* 1. Full-width 2-line architectural display headline (aifordevs.org rhythm) */}
        <div className="pb-5 lg:pb-7">
          <h1
            id="hero-title"
            className="font-display text-[clamp(2.35rem,5.8vw,4.9rem)] font-medium leading-[1.0] tracking-[-0.035em] text-ink"
          >
            <span className="block">Cocokkan struk bank.</span>
            <span
              className="block"
              style={{
                color: 'color-mix(in srgb, var(--ink-primary) 50%, transparent)',
              }}
            >
              Sebelum kuota dapur terpotong.
            </span>
          </h1>
        </div>

        {/* 2. Layered Architectural Stage Grid */}
        <div className="relative grid grid-cols-1 gap-4 lg:min-h-[540px] lg:grid-cols-12 lg:grid-rows-[auto_1fr_auto] lg:gap-0">
          {/* Isometric Diagram Canvas — full-bleed behind cutouts on desktop, 1st in stack on mobile */}
          <div className="order-1 overflow-hidden bg-[#eef2f6] lg:order-none lg:col-[1/-1] lg:row-[1/-1]">
            <div
              ref={sceneWrapRef}
              className="h-full w-full will-change-transform"
            >
              <svg
                viewBox="0 0 1400 580"
                role="img"
                aria-label="Diagram isometrik 5 tahap rekonsiliasi Ledgino: Struk, Mutasi, Risiko, Kuota Dapur, dan Keputusan."
                className="ledgino-iso-svg block h-auto w-full select-none lg:h-full lg:min-h-[540px] lg:object-cover"
              >
                <defs>
                  {/* Studio radial floor lighting */}
                  <radialGradient id="iso-stage-bg" cx="62%" cy="46%" r="58%">
                    <stop offset="0%" stopColor="#f6f9fc" />
                    <stop offset="68%" stopColor="#edf2f7" />
                    <stop offset="100%" stopColor="#e3eaf2" />
                  </radialGradient>

                  {/* Soft physical drop shadow for 3D blocks */}
                  <filter
                    id="iso-soft-shadow"
                    x="-25%"
                    y="-25%"
                    width="150%"
                    height="160%"
                  >
                    <feGaussianBlur in="SourceAlpha" stdDeviation="6.5" />
                    <feOffset dx="5" dy="9" result="offsetblur" />
                    <feComponentTransfer>
                      <feFuncA type="linear" slope="0.18" />
                    </feComponentTransfer>
                    <feMerge>
                      <feMergeNode />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>

                  {/* Per-station 3-face directional studio lighting gradients */}
                  {STAGE_NODES.map((node) => (
                    <g key={`grads-${node.id}`}>
                      <linearGradient
                        id={`grad-top-${node.id}`}
                        x1="0%"
                        y1="0%"
                        x2="100%"
                        y2="100%"
                      >
                        <stop offset="0%" stopColor={node.palette.topGrad[0]} />
                        <stop offset="100%" stopColor={node.palette.topGrad[1]} />
                      </linearGradient>
                      <linearGradient
                        id={`grad-left-${node.id}`}
                        x1="0%"
                        y1="0%"
                        x2="0%"
                        y2="100%"
                      >
                        <stop offset="0%" stopColor={node.palette.leftGrad[0]} />
                        <stop offset="100%" stopColor={node.palette.leftGrad[1]} />
                      </linearGradient>
                      <linearGradient
                        id={`grad-right-${node.id}`}
                        x1="0%"
                        y1="0%"
                        x2="0%"
                        y2="100%"
                      >
                        <stop offset="0%" stopColor={node.palette.rightGrad[0]} />
                        <stop offset="100%" stopColor={node.palette.rightGrad[1]} />
                      </linearGradient>
                    </g>
                  ))}

                  {/* Clips incoming receipt cubes flush at 01 Struk's right-front portal */}
                  <clipPath id="struk-intake-clip">
                    <polygon
                      points={poly([
                        [PORTAL_L_BOT[0], 580],
                        PORTAL_L_TOP,
                        PORTAL_R_TOP,
                        [PORTAL_R_TOP[0], 340],
                        [900, 340],
                        [900, 580],
                      ])}
                    />
                  </clipPath>
                </defs>

                {/* Studio lit floor canvas */}
                <rect width="1400" height="580" fill="url(#iso-stage-bg)" />

                {/* Isometric diamond floor grid */}
                <g
                  aria-hidden="true"
                  stroke="rgba(15, 23, 42, 0.065)"
                  strokeWidth="1"
                >
                  {FLOOR_GRID.map((line, i) => (
                    <line
                      key={i}
                      x1={line.x1}
                      y1={line.y1}
                      x2={line.x2}
                      y2={line.y2}
                    />
                  ))}
                </g>

                {/* Recessed architectural floor pads beneath each station */}
                <g aria-hidden="true">
                  {STAGE_NODES.map((node) => {
                    const padPts = [
                      iso(node.u0 - 0.8, node.v0 - 0.8, 0),
                      iso(node.u1 + 0.8, node.v0 - 0.8, 0),
                      iso(node.u1 + 0.8, node.v1 + 0.8, 0),
                      iso(node.u0 - 0.8, node.v1 + 0.8, 0),
                    ]
                    return (
                      <polygon
                        key={`pad-${node.id}`}
                        points={poly(padPts)}
                        fill={node.palette.pad}
                        stroke={node.palette.padStroke}
                        strokeWidth="1"
                      />
                    )
                  })}
                </g>

                {/* Grounded auxiliary isometric cube stacks on the floor */}
                <g aria-hidden="true">
                  {FLOOR_CUBES.map((cube, idx) => {
                    const t0 = iso(cube.u, cube.v, cube.h)
                    const t1 = iso(cube.u + cube.size, cube.v, cube.h)
                    const t2 = iso(cube.u + cube.size, cube.v + cube.size, cube.h)
                    const t3 = iso(cube.u, cube.v + cube.size, cube.h)
                    const b1 = iso(cube.u + cube.size, cube.v, 0)
                    const b2 = iso(cube.u + cube.size, cube.v + cube.size, 0)
                    const b3 = iso(cube.u, cube.v + cube.size, 0)
                    return (
                      <g key={`floor-cube-${idx}`}>
                        {/* Soft offset cast shadow */}
                        <polygon
                          points={poly([
                            iso(cube.u + 0.12, cube.v + 0.12, 0),
                            iso(cube.u + cube.size + 0.12, cube.v + 0.12, 0),
                            iso(cube.u + cube.size + 0.12, cube.v + cube.size + 0.12, 0),
                            iso(cube.u + 0.12, cube.v + cube.size + 0.12, 0),
                          ])}
                          fill="rgba(15, 23, 42, 0.13)"
                        />
                        <polygon
                          points={poly([t0, t1, t2, t3])}
                          fill={cube.top}
                        />
                        <polygon
                          points={poly([t3, t2, b2, b3])}
                          fill={cube.left}
                        />
                        <polygon
                          points={poly([t2, t1, b1, b2])}
                          fill={cube.right}
                        />
                        {/* Specular edge bevel */}
                        <polyline
                          points={poly([t3, t2, t1])}
                          fill="none"
                          stroke="rgba(255, 255, 255, 0.55)"
                          strokeWidth="0.8"
                        />
                        <line
                          x1={t2[0]}
                          y1={t2[1]}
                          x2={b2[0]}
                          y2={b2[1]}
                          stroke="rgba(255, 255, 255, 0.22)"
                          strokeWidth="0.7"
                        />
                      </g>
                    )
                  })}
                </g>

                {/* Continuous 3D recessed conveyor belt running beneath all 5 blocks + 12 traveling cubes */}
                <g aria-hidden="true">
                  {/* Soft floor drop shadow under main conveyor track */}
                  <g transform="translate(3, 5)" opacity="0.15">
                    <path
                      d={RAIL_FULL_PATH}
                      fill="none"
                      stroke="#0b1220"
                      strokeWidth="26"
                      strokeLinejoin="round"
                      strokeLinecap="round"
                    />
                  </g>

                  {/* True 3D isometric intake treadmill slab (exact 30° geometry, zero crooked butt-cap) */}
                  <g>
                    {/* Treadmill floor shadow */}
                    <polygon
                      points={poly([
                        iso(BELT_U0 + 0.08, BELT_V0 + 0.08, 0),
                        iso(BELT_U1 + 0.1, BELT_V0 + 0.08, 0),
                        iso(BELT_U1 + 0.1, BELT_V1 + 0.1, 0),
                        iso(BELT_U0 + 0.08, BELT_V1 + 0.1, 0),
                      ])}
                      fill="rgba(15, 23, 42, 0.15)"
                    />
                    {/* Left steel side frame */}
                    <polygon
                      points={poly([
                        iso(BELT_U0, BELT_V1, BELT_H),
                        iso(BELT_U1, BELT_V1, BELT_H),
                        iso(BELT_U1, BELT_V1, 0),
                        iso(BELT_U0, BELT_V1, 0),
                      ])}
                      fill="#334155"
                    />
                    {/* Tail-end 3D roller housing face */}
                    <polygon
                      points={poly([
                        iso(BELT_U1, BELT_V1, BELT_H),
                        iso(BELT_U1, BELT_V0, BELT_H),
                        iso(BELT_U1, BELT_V0, 0),
                        iso(BELT_U1, BELT_V1, 0),
                      ])}
                      fill="#1e293b"
                    />
                    {/* Top metallic deck flange */}
                    <polygon
                      points={poly([
                        iso(BELT_U0, BELT_V0, BELT_H),
                        iso(BELT_U1, BELT_V0, BELT_H),
                        iso(BELT_U1, BELT_V1, BELT_H),
                        iso(BELT_U0, BELT_V1, BELT_H),
                      ])}
                      fill="#475569"
                    />
                    {/* Inset dark rubber belt surface */}
                    <polygon
                      points={poly([
                        iso(BELT_U0, BELT_V0 + 0.07, BELT_H),
                        iso(BELT_U1 - 0.08, BELT_V0 + 0.07, BELT_H),
                        iso(BELT_U1 - 0.08, BELT_V1 - 0.07, BELT_H),
                        iso(BELT_U0, BELT_V1 - 0.07, BELT_H),
                      ])}
                      fill="#0f172a"
                    />
                    {/* Crisp isometric belt slats */}
                    {BELT_SLAT_US.map((uPos) => {
                      const sA = iso(uPos, BELT_V0 + 0.1, BELT_H)
                      const sB = iso(uPos, BELT_V1 - 0.1, BELT_H)
                      return (
                        <line
                          key={uPos}
                          x1={sA[0]}
                          y1={sA[1]}
                          x2={sB[0]}
                          y2={sB[1]}
                          stroke="rgba(148, 163, 184, 0.25)"
                          strokeWidth="1.2"
                        />
                      )
                    })}
                    {/* Specular front-tail ridge */}
                    <polyline
                      points={poly([
                        iso(BELT_U0, BELT_V1, BELT_H),
                        iso(BELT_U1, BELT_V1, BELT_H),
                        iso(BELT_U1, BELT_V0, BELT_H),
                      ])}
                      fill="none"
                      stroke="rgba(226, 232, 240, 0.4)"
                      strokeWidth="0.9"
                    />
                  </g>

                  {/* Unified main rail bed: metallic guardrails + rubber belt + roller slats */}
                  <path
                    d={RAIL_FULL_PATH}
                    fill="none"
                    stroke="#475569"
                    strokeWidth="24"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                  />
                  <path
                    d={RAIL_FULL_PATH}
                    fill="none"
                    stroke="#0f172a"
                    strokeWidth="18"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                  />
                  <path
                    d={RAIL_FULL_PATH}
                    fill="none"
                    stroke="rgba(148, 163, 184, 0.26)"
                    strokeWidth="14"
                    strokeDasharray="2 7"
                    strokeLinejoin="round"
                  />

                  {/* Scroll-driven inked accent legs + 3 staggered traveling cubes per leg */}
                  {TRACK_SEGMENTS.map((seg, idx) => {
                    const [x1, y1] = seg.from
                    const [x2, y2] = seg.to
                    const d = `M ${x1} ${y1} L ${x2} ${y2}`
                    const [fx, fy] = seg.flowFrom
                    const dx = Math.round((seg.flowTo[0] - fx) * 10) / 10
                    const dy = Math.round((seg.flowTo[1] - fy) * 10) / 10
                    return (
                      <g key={`track-${idx}`}>
                        <path
                          ref={(el) => {
                            traceRefs.current[idx] = el
                          }}
                          d={d}
                          pathLength={1}
                          fill="none"
                          stroke="#38bdf8"
                          strokeWidth="3.5"
                          strokeLinecap="round"
                          strokeDasharray="1 1"
                          strokeDashoffset="1"
                        />

                        {[0, 1, 2].map((cubeStep) => (
                          <g
                            key={`token-${idx}-${cubeStep}`}
                            className="iso-token-flow"
                            style={
                              {
                                '--flow-dx': `${dx}px`,
                                '--flow-dy': `${dy}px`,
                                animationDelay: `${-(cubeStep * 0.7 + idx * 0.22)}s`,
                              } as CSSProperties
                            }
                          >
                            {/* Contact shadow on belt */}
                            <polygon
                              points={`${fx},${fy + 1} ${fx + 10.5},${fy + 6.5} ${fx},${fy + 11.5} ${fx - 10.5},${fy + 6.5}`}
                              fill="rgba(2, 6, 23, 0.38)"
                            />
                            <polygon
                              points={`${fx},${fy - 11} ${fx + 9.5},${fy - 5.5} ${fx},${fy} ${fx - 9.5},${fy - 5.5}`}
                              fill={seg.cubeTop}
                            />
                            <polygon
                              points={`${fx - 9.5},${fy - 5.5} ${fx},${fy} ${fx},${fy + 8} ${fx - 9.5},${fy + 2.5}`}
                              fill={seg.cubeLeft}
                            />
                            <polygon
                              points={`${fx},${fy} ${fx + 9.5},${fy - 5.5} ${fx + 9.5},${fy + 2.5} ${fx},${fy + 8}`}
                              fill={seg.cubeRight}
                            />
                            <polyline
                              points={`${fx - 9.5},${fy - 5.5} ${fx},${fy} ${fx + 9.5},${fy - 5.5}`}
                              fill="none"
                              stroke="rgba(255,255,255,0.55)"
                              strokeWidth="0.7"
                            />
                          </g>
                        ))}
                      </g>
                    )
                  })}
                </g>

                {/* 5 Interactive 3D Isometric Station Blocks */}
                {DRAW_ORDER.map((idx) => {
                  const node = STAGE_NODES[idx]
                  const isActive = activeHighlight === idx

                  const t0 = iso(node.u0, node.v0, node.h)
                  const t1 = iso(node.u1, node.v0, node.h)
                  const t2 = iso(node.u1, node.v1, node.h)
                  const t3 = iso(node.u0, node.v1, node.h)

                  const b1 = iso(node.u1, node.v0, 0)
                  const b2 = iso(node.u1, node.v1, 0)
                  const b3 = iso(node.u0, node.v1, 0)

                  const labelAnchor = iso(node.u0 + 0.3, node.v1 - 0.24, node.h)
                  const leftFaceOrigin = iso(node.u0 + 0.25, node.v1, node.h - 0.28)
                  const rightFaceOrigin = iso(node.u1, node.v1 - 0.25, node.h - 0.28)

                  return (
                    <g
                      key={node.id}
                      role="button"
                      tabIndex={0}
                      aria-label={`Tahap ${node.num} ${node.title}: ${node.subLines.join(', ')}`}
                      className="iso-block cursor-pointer outline-none"
                      data-active={isActive}
                      onMouseEnter={() => {
                        setHoveredStage(idx)
                        setBriefIndex(node.briefIndex)
                      }}
                      onMouseLeave={() => setHoveredStage(null)}
                      onFocus={() => {
                        setHoveredStage(idx)
                        setBriefIndex(node.briefIndex)
                      }}
                      onBlur={() => setHoveredStage(null)}
                      onClick={() => handleNodeClick(node)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault()
                          handleNodeClick(node)
                        }
                      }}
                    >
                      {/* Layered floor shadow: diffused cast shadow + tight ambient occlusion footprint */}
                      <polygon
                        points={poly([
                          iso(node.u0 + 0.18, node.v0 + 0.18, 0),
                          iso(node.u1 + 0.28, node.v0 + 0.18, 0),
                          iso(node.u1 + 0.28, node.v1 + 0.28, 0),
                          iso(node.u0 + 0.18, node.v1 + 0.28, 0),
                        ])}
                        fill="rgba(15, 23, 42, 0.16)"
                        filter="url(#iso-soft-shadow)"
                      />
                      <polygon
                        points={poly([
                          iso(node.u0 + 0.04, node.v0 + 0.04, 0),
                          iso(node.u1 + 0.06, node.v0 + 0.04, 0),
                          iso(node.u1 + 0.06, node.v1 + 0.06, 0),
                          iso(node.u0 + 0.04, node.v1 + 0.06, 0),
                        ])}
                        fill="rgba(15, 23, 42, 0.22)"
                      />

                      <g className="iso-block-lift">
                        {/* Top face (directional studio gradient) */}
                        <polygon
                          points={poly([t0, t1, t2, t3])}
                          fill={`url(#grad-top-${node.id})`}
                          stroke={isActive ? '#0369a1' : 'rgba(15,23,42,0.12)'}
                          strokeWidth={isActive ? '1.8' : '0.8'}
                        />
                        {/* Left-front face (key light + bottom ambient occlusion) */}
                        <polygon
                          points={poly([t3, t2, b2, b3])}
                          fill={`url(#grad-left-${node.id})`}
                        />
                        {/* Right-front face (deeper shadow + floor bounce) */}
                        <polygon
                          points={poly([t2, t1, b1, b2])}
                          fill={`url(#grad-right-${node.id})`}
                        />

                        {/* Machined specular bevel highlights & bottom occlusion edge */}
                        <g aria-hidden="true" fill="none">
                          <polyline
                            points={poly([t3, t2, t1])}
                            stroke={node.palette.rimLight}
                            strokeWidth="1.25"
                            strokeLinejoin="round"
                          />
                          <line
                            x1={t2[0]}
                            y1={t2[1]}
                            x2={b2[0]}
                            y2={b2[1]}
                            stroke={node.palette.rimLight}
                            strokeOpacity="0.4"
                            strokeWidth="1"
                          />
                          <polyline
                            points={poly([b3, b2, b1])}
                            stroke="rgba(2, 6, 23, 0.26)"
                            strokeWidth="1"
                          />
                        </g>

                        {/* 01 Struk hardware: optical scanner slit cleanly clear of title + machined portal hood */}
                        {node.variant === 'receipt' && (
                          <g aria-hidden="true">
                            <polygon
                              points={poly([
                                iso(node.u1 - 0.85, node.v0 + 0.3, node.h),
                                iso(node.u1 - 0.32, node.v0 + 0.3, node.h),
                                iso(node.u1 - 0.32, node.v1 - 0.3, node.h),
                                iso(node.u1 - 0.85, node.v1 - 0.3, node.h),
                              ])}
                              fill="#0f172a"
                              fillOpacity="0.07"
                              stroke="rgba(15, 23, 42, 0.14)"
                              strokeWidth="0.85"
                            />
                            <line
                              x1={iso(node.u1 - 0.58, node.v0 + 0.42, node.h)[0]}
                              y1={iso(node.u1 - 0.58, node.v0 + 0.42, node.h)[1]}
                              x2={iso(node.u1 - 0.58, node.v1 - 0.42, node.h)[0]}
                              y2={iso(node.u1 - 0.58, node.v1 - 0.42, node.h)[1]}
                              stroke="#0284c7"
                              strokeOpacity="0.65"
                              strokeWidth="1.5"
                              strokeLinecap="round"
                            />
                            <polygon
                              points={poly([
                                iso(2.9, 2.15, BELT_H),
                                iso(2.9, 2.15, BELT_H + 0.64),
                                iso(2.9, 1.47, BELT_H + 0.64),
                                iso(2.9, 1.47, BELT_H),
                              ])}
                              fill="#475569"
                            />
                            <polygon
                              points={poly([
                                PORTAL_L_BOT,
                                PORTAL_L_TOP,
                                PORTAL_R_TOP,
                                PORTAL_R_BOT,
                              ])}
                              fill="#060a12"
                            />
                            <polyline
                              points={poly([PORTAL_L_TOP, PORTAL_R_TOP])}
                              fill="none"
                              stroke="#94a3b8"
                              strokeWidth="1.1"
                            />
                          </g>
                        )}

                        {/* 02 Mutasi hardware: 3D recessed drawer grooves */}
                        {node.variant === 'ledger' && (
                          <g aria-hidden="true" fill="none">
                            {[0.74, 1.48].map((zLayer) => {
                              const l0 = iso(node.u0, node.v1, zLayer)
                              const l1 = iso(node.u1, node.v1, zLayer)
                              const l2 = iso(node.u1, node.v0, zLayer)
                              const hl0 = iso(node.u0, node.v1, zLayer - 0.04)
                              const hl1 = iso(node.u1, node.v1, zLayer - 0.04)
                              const hl2 = iso(node.u1, node.v0, zLayer - 0.04)
                              return (
                                <g key={zLayer}>
                                  <polyline
                                    points={poly([l0, l1, l2])}
                                    stroke="rgba(3, 25, 46, 0.52)"
                                    strokeWidth="1.7"
                                  />
                                  <polyline
                                    points={poly([hl0, hl1, hl2])}
                                    stroke="rgba(186, 230, 253, 0.36)"
                                    strokeWidth="0.85"
                                  />
                                </g>
                              )
                            })}
                          </g>
                        )}

                        {/* 04 Kuota Dapur hardware: back-corner vent louvers cleanly clear of title */}
                        {node.variant === 'quota' && (
                          <g aria-hidden="true">
                            {[0, 1, 2, 3].map((vIdx) => {
                              const pA = iso(node.u1 - 1.35 + vIdx * 0.24, node.v0 + 0.55, node.h)
                              const pB = iso(node.u1 - 1.35 + vIdx * 0.24, node.v0 + 1.35, node.h)
                              return (
                                <line
                                  key={vIdx}
                                  x1={pA[0]}
                                  y1={pA[1]}
                                  x2={pB[0]}
                                  y2={pB[1]}
                                  stroke="rgba(5, 46, 22, 0.24)"
                                  strokeWidth="1.6"
                                  strokeLinecap="round"
                                />
                              )
                            })}
                          </g>
                        )}

                        {/* 05 Keputusan hardware: confirmation status keycap cleanly clear of title */}
                        {node.variant === 'decision' && (
                          <polygon
                            aria-hidden="true"
                            points={poly([
                              iso(node.u1 - 0.9, node.v1 - 0.72, node.h),
                              iso(node.u1 - 0.42, node.v1 - 0.72, node.h),
                              iso(node.u1 - 0.42, node.v1 - 0.42, node.h),
                              iso(node.u1 - 0.9, node.v1 - 0.42, node.h),
                            ])}
                            fill="#38bdf8"
                            fillOpacity="0.85"
                          />
                        )}

                        {/* Top-face isometric title */}
                        <g
                          transform={`matrix(0.866, -0.5, 0.866, 0.5, ${labelAnchor[0]}, ${labelAnchor[1]})`}
                        >
                          <text
                            x="0"
                            y="0"
                            fill={node.palette.inkTop}
                            opacity="0.7"
                            fontFamily="var(--font-code)"
                            fontSize="11"
                            fontWeight="600"
                            letterSpacing="0.08em"
                          >
                            {node.num}
                          </text>
                          <text
                            x="0"
                            y="21"
                            fill={node.palette.inkTop}
                            fontFamily="var(--font-head)"
                            fontSize="18"
                            fontWeight="600"
                            letterSpacing="-0.02em"
                          >
                            {node.title}
                          </text>
                        </g>

                        {/* Left-front face labels (for 02 Mutasi, centered individually inside each drawer tier) */}
                        <g
                          transform={`matrix(0.866, 0.5, 0, 1, ${leftFaceOrigin[0]}, ${leftFaceOrigin[1]})`}
                        >
                          {node.subLines.map((line, lineIdx) => (
                            <text
                              key={line}
                              x="0"
                              y={
                                node.variant === 'ledger'
                                  ? 8 + lineIdx * 24
                                  : 12 + lineIdx * 15
                              }
                              fill={node.palette.inkSide}
                              fontFamily="var(--font-code)"
                              fontSize="9.5"
                              fontWeight="600"
                              letterSpacing="0.07em"
                            >
                              {line}
                            </text>
                          ))}
                        </g>

                        {/* Right-front face live matrix (18-box quota grid on 04 Kuota, status bars on others) */}
                        <g
                          transform={`matrix(0.866, -0.5, 0, 1, ${rightFaceOrigin[0]}, ${rightFaceOrigin[1]})`}
                          aria-hidden="true"
                        >
                          {node.variant === 'quota' ? (
                            // Recessed dark OLED bezel + 6x3 (18 box) glowing kitchen quota matrix
                            <>
                              <rect
                                x="1"
                                y="5"
                                width="107"
                                height="58"
                                rx="3"
                                fill="rgba(5, 28, 14, 0.62)"
                                stroke="rgba(187, 247, 208, 0.26)"
                                strokeWidth="1"
                              />
                              {Array.from({ length: 18 }).map((_, cellIdx) => {
                                const col = cellIdx % 6
                                const row = Math.floor(cellIdx / 6)
                                return (
                                  <rect
                                    key={cellIdx}
                                    x={6 + col * 17}
                                    y={10 + row * 18}
                                    width="12"
                                    height="12"
                                    rx="1.5"
                                    fill={
                                      cellIdx === 17
                                        ? 'rgba(255,255,255,0.16)'
                                        : node.palette.cellLit
                                    }
                                    className={
                                      cellIdx < 17 ? 'iso-matrix-cell' : undefined
                                    }
                                    style={
                                      cellIdx < 17
                                        ? { animationDelay: `${(cellIdx % 6) * 0.45}s` }
                                        : undefined
                                    }
                                  />
                                )
                              })}
                            </>
                          ) : node.variant === 'ledger' ? (
                            // Seated cleanly inside 02 Mutasi's middle drawer (zero seam intersection)
                            <>
                              <rect
                                x="4"
                                y="22"
                                width="61"
                                height="14"
                                rx="2"
                                fill="rgba(2, 6, 23, 0.36)"
                                stroke="rgba(186, 230, 253, 0.2)"
                                strokeWidth="0.8"
                              />
                              {[0, 1, 2, 3].map((col) => (
                                <rect
                                  key={col}
                                  x={8 + col * 14}
                                  y={26}
                                  width="10"
                                  height="6"
                                  rx="1"
                                  fill={
                                    col < 3
                                      ? node.palette.cellLit
                                      : node.palette.cellFill
                                  }
                                />
                              ))}
                            </>
                          ) : node.variant === 'receipt' ? (
                            // 3 static OCR status indicators in the clear upper-right wall
                            [0, 1, 2].map((ledIdx) => (
                              <rect
                                key={ledIdx}
                                x={48 + ledIdx * 14}
                                y={10}
                                width="9"
                                height="5"
                                rx="1"
                                fill={
                                  ledIdx === 0
                                    ? node.palette.cellLit
                                    : node.palette.cellFill
                                }
                              />
                            ))
                          ) : (
                            // Recessed indicator bay (calm static indicators; avoids noisy loops per R-19)
                            <>
                              <rect
                                x="2"
                                y="6"
                                width="63"
                                height="27"
                                rx="2"
                                fill="rgba(2, 6, 23, 0.34)"
                                stroke="rgba(255, 255, 255, 0.14)"
                                strokeWidth="0.8"
                              />
                              {Array.from({ length: 8 }).map((_, cellIdx) => {
                                const col = cellIdx % 4
                                const row = Math.floor(cellIdx / 4)
                                return (
                                  <rect
                                    key={cellIdx}
                                    x={6 + col * 15}
                                    y={10 + row * 12}
                                    width="10"
                                    height="7"
                                    rx="1"
                                    fill={
                                      cellIdx % 3 === 0
                                        ? node.palette.cellLit
                                        : node.palette.cellFill
                                    }
                                  />
                                )
                              })}
                            </>
                          )}
                        </g>
                      </g>
                    </g>
                  )
                })}

                {/* Live incoming receipt queue marching on top of the 3D belt into 01 Struk's portal */}
                <g aria-hidden="true" clipPath="url(#struk-intake-clip)">
                  {INTAKE_CUBES.map((cube, idx) => {
                    const t0 = iso(INTAKE_START_U, INTAKE_V, BELT_H + INTAKE_H)
                    const t1 = iso(INTAKE_START_U + INTAKE_SIZE, INTAKE_V, BELT_H + INTAKE_H)
                    const t2 = iso(INTAKE_START_U + INTAKE_SIZE, INTAKE_V + INTAKE_SIZE, BELT_H + INTAKE_H)
                    const t3 = iso(INTAKE_START_U, INTAKE_V + INTAKE_SIZE, BELT_H + INTAKE_H)
                    const b1 = iso(INTAKE_START_U + INTAKE_SIZE, INTAKE_V, BELT_H)
                    const b2 = iso(INTAKE_START_U + INTAKE_SIZE, INTAKE_V + INTAKE_SIZE, BELT_H)
                    const b3 = iso(INTAKE_START_U, INTAKE_V + INTAKE_SIZE, BELT_H)
                    return (
                      <g
                        key={`intake-cube-${idx}`}
                        className="iso-intake-cube"
                        style={
                          {
                            '--intake-dx': `${INTAKE_FLOW_DX}px`,
                            '--intake-dy': `${INTAKE_FLOW_DY}px`,
                            animationDelay: `${cube.delay}s`,
                          } as CSSProperties
                        }
                      >
                        <polygon
                          points={poly([
                            iso(INTAKE_START_U + 0.03, INTAKE_V + 0.03, BELT_H),
                            iso(INTAKE_START_U + INTAKE_SIZE + 0.03, INTAKE_V + 0.03, BELT_H),
                            iso(INTAKE_START_U + INTAKE_SIZE + 0.03, INTAKE_V + INTAKE_SIZE + 0.03, BELT_H),
                            iso(INTAKE_START_U + 0.03, INTAKE_V + INTAKE_SIZE + 0.03, BELT_H),
                          ])}
                          fill="rgba(2, 6, 23, 0.28)"
                        />
                        <polygon points={poly([t0, t1, t2, t3])} fill={cube.top} />
                        <polygon points={poly([t3, t2, b2, b3])} fill={cube.left} />
                        <polygon points={poly([t2, t1, b1, b2])} fill={cube.right} />
                        <polyline
                          points={poly([t3, t2, t1])}
                          fill="none"
                          stroke="rgba(255, 255, 255, 0.65)"
                          strokeWidth="0.8"
                        />
                      </g>
                    )
                  })}
                </g>
              </svg>
            </div>
          </div>

          {/* Top-left White Editorial Cutout (.heroIntro) */}
          <div className="order-2 bg-surface pt-2 lg:z-10 lg:order-none lg:col-[1/span_5] lg:row-[1/2] lg:pt-0 lg:pr-6 lg:pb-6 xl:col-[1/span_4]">
            <p className="max-w-[44ch] text-base leading-relaxed text-ink-muted">
              Ledgino membaca foto bukti bayar, mencocokkan mutasi bank, dan
              menahan pesanan bermasalah agar pemilik usaha memutuskan alokasi
              kuota dengan tenang.
            </p>

            <div className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <Link
                to="/login"
                className="hero-cta-primary group inline-flex min-h-11 items-center justify-between gap-2 bg-ink px-4 py-2.5 text-sm font-medium text-white transition-colors"
              >
                <span className="relative z-10">Coba Akun Demo</span>
                <ArrowRight
                  className="relative z-10 size-4 transition-transform duration-300 group-hover:translate-x-0.5"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              </Link>

              <Link
                to="/preview"
                className="group inline-flex min-h-11 items-center justify-between gap-2 border border-hairline bg-surface px-4 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-subtle"
              >
                <span>Lihat Tinjauan</span>
                <ArrowRight
                  className="size-4 text-ink-muted transition-transform duration-300 group-hover:translate-x-0.5 group-hover:text-ink"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              </Link>
            </div>
          </div>

          {/* Bottom-left Floating Reconciliation Ledger Slip (.heroTicker) */}
          <div className="order-3 lg:z-10 lg:order-none lg:col-[1/span_5] lg:row-[3/4] lg:max-w-[392px] lg:self-end lg:p-5 xl:col-[1/span_4]">
            <article
              aria-live="polite"
              aria-label="Slip rekonsiliasi buku kas sintetis"
              onMouseEnter={() => setIsCardHovered(true)}
              onMouseLeave={() => setIsCardHovered(false)}
              className="relative overflow-hidden border border-hairline bg-surface shadow-[0_12px_28px_rgba(15,23,42,0.07)]"
            >
              {/* Top ledger header strip: slip index, synthetic label, pause control, step tabs */}
              <div className="flex items-center justify-between gap-2 border-b border-hairline bg-canvas px-3.5 py-2">
                <div className="flex items-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-[0.09em] tabular-nums">
                  <span className="text-ink">
                    SLIP {String(briefIndex + 1).padStart(2, '0')}/04
                  </span>
                  <span className="border border-hairline bg-surface px-1.5 py-0.5 text-[9px] text-ink-muted">
                    DATA SINTETIS
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <div
                    role="tablist"
                    aria-label="Pilih slip rekonsiliasi buku kas"
                    className="flex items-center gap-1"
                  >
                    {HERO_BRIEFS.map((item, idx) => (
                      <button
                        key={item.code}
                        type="button"
                        role="tab"
                        aria-selected={idx === briefIndex}
                        aria-label={`Slip ${idx + 1}: ${item.tag}`}
                        onClick={() => setBriefIndex(idx)}
                        className="relative h-5 w-4 flex items-center"
                      >
                        <span className="relative block h-[3px] w-full overflow-hidden bg-ink/15">
                          {idx === briefIndex && (
                            <span
                              key={`seg-${briefIndex}`}
                              data-paused={tickerPaused ? 'true' : undefined}
                              className="hero-ticker-bar absolute inset-0 origin-left bg-accent"
                            />
                          )}
                          {idx < briefIndex && (
                            <span className="absolute inset-0 bg-ink" />
                          )}
                        </span>
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    aria-label={isPaused ? 'Lanjutkan rotasi slip' : 'Jeda rotasi slip'}
                    aria-pressed={isPaused}
                    onClick={() => setIsPaused((prev) => !prev)}
                    className="inline-flex size-6 items-center justify-center border border-hairline bg-surface text-ink-muted transition-colors hover:bg-subtle hover:text-ink"
                  >
                    {isPaused ? (
                      <Play className="size-3" strokeWidth={2} aria-hidden="true" />
                    ) : (
                      <Pause className="size-3" strokeWidth={2} aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              {/* Ledger body: status + ref header, then 2-column Struk vs Mutasi comparison */}
              <div key={`brief-${briefIndex}`} className="animate-tab-swap">
                <div className="flex items-center justify-between gap-2 px-3.5 pt-3 pb-2 font-mono text-[10px] uppercase tracking-[0.07em] tabular-nums">
                  <span
                    className={`inline-flex items-center gap-1.5 border px-1.5 py-0.5 font-semibold ${TONE_BADGE[activeBrief.tone]}`}
                  >
                    <span
                      aria-hidden="true"
                      className={`size-1.5 ${TONE_DOT[activeBrief.tone]}`}
                    />
                    {activeBrief.tag}
                  </span>
                  <span className="text-ink-muted">
                    {activeBrief.code} · {activeBrief.slot}
                  </span>
                </div>

                {/* Double-entry comparison grid: Klaim Struk vs Mutasi Bank */}
                <div className="grid grid-cols-2 divide-x divide-hairline border-y border-hairline bg-canvas/50 tabular-nums">
                  <div className="px-3.5 py-2.5">
                    <p className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
                      Klaim Struk
                    </p>
                    <p className="mt-0.5 font-display text-[15px] font-semibold tracking-[-0.015em] text-ink">
                      {activeBrief.claimAmount}
                    </p>
                    <p className="mt-0.5 text-[11px] text-ink-muted">
                      {activeBrief.claimDetail}
                    </p>
                  </div>

                  <div className="px-3.5 py-2.5">
                    <p className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
                      Mutasi Bank
                    </p>
                    <p
                      className={`mt-0.5 font-display text-[15px] font-semibold tracking-[-0.015em] ${TONE_TEXT[activeBrief.tone]}`}
                    >
                      {activeBrief.bankResult}
                    </p>
                    <p className="mt-0.5 text-[11px] text-ink-muted">
                      {activeBrief.bankDetail}
                    </p>
                  </div>
                </div>

                {/* Verdict & direct simulator jump */}
                <div className="flex items-center justify-between gap-2 px-3.5 py-2 text-[11px]">
                  <span className="font-medium text-ink">
                    {activeBrief.verdict}
                  </span>
                  <a
                    href="#cara-kerja"
                    className="inline-flex shrink-0 items-center gap-1 font-mono text-[10px] font-semibold uppercase tracking-[0.06em] text-accent hover:text-accent-hover"
                  >
                    <span>Uji</span>
                    <ArrowRight className="size-3" strokeWidth={2} aria-hidden="true" />
                  </a>
                </div>
              </div>
            </article>
          </div>
        </div>
      </div>

      {/* Stippled architectural divider band (aifordevs.org --paper rhythm) */}
      <div
        aria-hidden="true"
        className="hero-stipple-band mt-6 h-12 border-y border-hairline lg:mt-8 lg:h-16"
      />
    </section>
  )
}
