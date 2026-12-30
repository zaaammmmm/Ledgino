import type { CSSProperties } from 'react'
import {
  FLOOR_CUBES,
  FLOOR_PULSE_TILES,
  FLOOR_TILE_LAYERS,
  iso,
  poly,
} from '@/lib/heroIsoMath'

export function HeroFloorLayer() {
  return (
    <>
      {/* Uniform gutter canvas behind full-bleed isometric floor tiles */}
      <rect width="1400" height="580" fill="#e6edf4" />

      {/* Wide multi-tile isometric floor grid + 3-tier tinted station zones */}
      <g aria-hidden="true">
        {FLOOR_TILE_LAYERS.map((layer, i) => (
          <path key={`floor-layer-${i}`} d={layer.d} fill={layer.fill} />
        ))}
      </g>

      {/* Paired glowing floor-tile pulses leading into each satellite cluster */}
      <g aria-hidden="true">
        {FLOOR_PULSE_TILES.map((tile, idx) => (
          <path
            key={`floor-pulse-${idx}`}
            d={tile.d}
            fill={tile.fill}
            className="iso-floor-pulse"
            style={{ '--t': tile.delay } as CSSProperties}
          />
        ))}
      </g>

      {/* 9 Auxiliary Satellite Cubes (soft rounded clay blocks, press animation preserved) */}
      <g aria-hidden="true">
        {FLOOR_CUBES.map((cube, idx) => {
          const pad = 0.055
          const u0 = cube.u + pad
          const v0 = cube.v + pad
          const u1 = cube.u + cube.size - pad
          const v1 = cube.v + cube.size - pad
          const t0 = iso(u0, v0, cube.h)
          const t1 = iso(u1, v0, cube.h)
          const t2 = iso(u1, v1, cube.h)
          const t3 = iso(u0, v1, cube.h)
          const b1 = iso(u1, v0, 0)
          const b2 = iso(u1, v1, 0)
          const b3 = iso(u0, v1, 0)
          return (
            <g key={`floor-cube-${idx}`}>
              <polygon
                points={poly([
                  iso(u0 + 0.08, v0 + 0.08, 0),
                  iso(u1 + 0.08, v0 + 0.08, 0),
                  iso(u1 + 0.08, v1 + 0.08, 0),
                  iso(u0 + 0.08, v1 + 0.08, 0),
                ])}
                fill="rgba(15, 23, 42, 0.1)"
                stroke="rgba(15, 23, 42, 0.1)"
                strokeWidth="9"
                strokeLinejoin="round"
              />
              <g clipPath={`url(#sat-socket-clip-${idx})`}>
                <g
                  className="iso-floor-press"
                  style={{ '--t': cube.pressDelay } as CSSProperties}
                >
                  <polygon
                    points={poly([t3, t2, b2, b3])}
                    fill={cube.left}
                    stroke={cube.left}
                    strokeWidth="9"
                    strokeLinejoin="round"
                  />
                  <polygon
                    points={poly([t2, t1, b1, b2])}
                    fill={cube.right}
                    stroke={cube.right}
                    strokeWidth="9"
                    strokeLinejoin="round"
                  />
                  <polygon
                    points={poly([t0, t1, t2, t3])}
                    fill={cube.top}
                    stroke={cube.top}
                    strokeWidth="9"
                    strokeLinejoin="round"
                  />
                  <polyline
                    points={poly([t3, t2, t1])}
                    fill="none"
                    stroke="rgba(255, 255, 255, 0.52)"
                    strokeWidth="0.95"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </g>
              </g>
            </g>
          )
        })}
      </g>
    </>
  )
}
