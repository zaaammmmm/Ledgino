// Isometric diamond slab geometry (desktop viewBox 0 0 560 440; compact viewBox 228 18 312 408)
export const SLAB_CX = 376
export const SLAB_YS = [104, 214, 324] as const
export const SLAB_RX = 136
export const SLAB_RY = 76
export const SLAB_THICK = 16

export function diamondPts(cx: number, cy: number, rx: number, ry: number) {
  return `${cx},${cy - ry} ${cx + rx},${cy} ${cx},${cy + ry} ${cx - rx},${cy}`
}

export function sIso(
  cx: number,
  cy: number,
  u: number,
  v: number,
  z = 0,
): [number, number] {
  return [
    Math.round((cx + (u - v) * 15.4) * 10) / 10,
    Math.round((cy + (u + v) * 8.5 - z * 13.5) * 10) / 10,
  ]
}

export function pts(coords: Array<[number, number]>) {
  return coords.map(([x, y]) => `${x},${y}`).join(' ')
}

export function boxFaces(
  cx: number,
  cy: number,
  u0: number,
  u1: number,
  v0: number,
  v1: number,
  z0: number,
  z1: number,
) {
  const t0 = sIso(cx, cy, u0, v0, z1)
  const t1 = sIso(cx, cy, u1, v0, z1)
  const t2 = sIso(cx, cy, u1, v1, z1)
  const t3 = sIso(cx, cy, u0, v1, z1)
  const b1 = sIso(cx, cy, u1, v0, z0)
  const b2 = sIso(cx, cy, u1, v1, z0)
  const b3 = sIso(cx, cy, u0, v1, z0)
  return {
    top: pts([t0, t1, t2, t3]),
    left: pts([t3, t2, b2, b3]),
    right: pts([t2, t1, b1, b2]),
    ridge: pts([t3, t2, t1]),
  }
}

export function serratedReceiptPts(
  cx: number,
  cy: number,
  u0: number,
  u1: number,
  v0: number,
  v1: number,
  z: number,
  teeth = 6,
) {
  const out: Array<[number, number]> = []
  const step = (u1 - u0) / teeth
  for (let i = 0; i < teeth; i++) {
    out.push(sIso(cx, cy, u0 + i * step, v0, z))
    out.push(sIso(cx, cy, u0 + (i + 0.5) * step, v0 + 0.14, z))
  }
  out.push(sIso(cx, cy, u1, v0, z))
  for (let i = teeth; i > 0; i--) {
    out.push(sIso(cx, cy, u0 + i * step, v1, z))
    out.push(sIso(cx, cy, u0 + (i - 0.5) * step, v1 - 0.14, z))
  }
  out.push(sIso(cx, cy, u0, v1, z))
  return pts(out)
}
