import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { formatTokens } from '../api'
import type { TokenStats } from '../types'
import Icon from './Icon'

/** Count-up (original chart): the header value animates to the hovered
 * point's value over ~400ms. */
function useCountUp(target: number, duration = 400): number {
  const [value, setValue] = useState(target)
  const valueRef = useRef(target)
  useEffect(() => {
    const from = valueRef.current
    if (from === target) {
      setValue(target)
      return
    }
    const start = performance.now()
    let raf = 0
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration)
      const eased = 1 - Math.pow(1 - t, 3)
      const v = from + (target - from) * eased
      valueRef.current = v
      setValue(v)
      if (t < 1) {
        raf = requestAnimationFrame(tick)
      }
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [target, duration])
  return value
}

/**
 * Token chart shell: loading, empty and loaded states all render the
 * exact same geometry (same header rows, same aspect-[320/110] chart
 * area, same date row), so the block never changes height when the
 * async stats arrive. Before this, the slot was three different
 * heights — empty ~54px, skeleton 190px, loaded ~296px at the 609px
 * drawer width — and the swap landed right at the end of the 480ms
 * genie, pushing the description/comments down in one frame.
 * The placeholders use &nbsp; inside inline-block spans so their line
 * boxes are exactly the loaded text's line heights (text-xs 16px,
 * text-xl 28px, 11px row 16.5px); the chart area is an aspect-ratio
 * box because the loaded SVG's height is width * 110/320.
 */
/** Smooth path through points (Catmull-Rom spline as cubic Beziers).
 * Round 15: the MOVEXA reference curve is smooth, not segmented; both
 * themes use it, only the fill/colour tokens differ per theme. */
function smoothPath(pts: readonly (readonly [number, number])[]): string {
  if (pts.length < 2) return pts.length ? `M${pts[0][0]},${pts[0][1]}` : ''
  let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)]
    const p1 = pts[i]
    const p2 = pts[i + 1]
    const p3 = pts[Math.min(pts.length - 1, i + 2)]
    const c1x = p1[0] + (p2[0] - p0[0]) / 6
    const c1y = p1[1] + (p2[1] - p0[1]) / 6
    const c2x = p2[0] - (p3[0] - p1[0]) / 6
    const c2y = p2[1] - (p3[1] - p1[1]) / 6
    d += ` C${c1x.toFixed(1)},${c1y.toFixed(1)} ${c2x.toFixed(1)},${c2y.toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`
  }
  return d
}

export default function TokenChart({ stats, loading }: { stats: TokenStats | null; loading?: boolean }) {
  const points = stats?.points ?? []
  const [hover, setHover] = useState<number | null>(null)
  const svgRef = useRef<SVGSVGElement>(null)
  const uid = useId().replaceAll(':', '')
  const gradientId = `tokenFill-${uid}`
  const patternId = `tokenTex-${uid}`
  const maskId = `tokenMask-${uid}`
  const fadeId = `tokenFade-${uid}`
  const hoveredValue = hover != null && points[hover] ? points[hover].tokens : (stats?.total_tokens ?? 0)
  const displayValue = useCountUp(hoveredValue)

  const coords = useMemo(() => {
    if (points.length < 2) return []
    const W = 320
    const H = 110
    const PAD = 6
    const max = Math.max(...points.map((p) => p.tokens))
    const min = Math.min(...points.map((p) => p.tokens))
    const span = max - min || 1
    return points.map((p, i) => {
      const x = PAD + (i / (points.length - 1)) * (W - PAD * 2)
      const y = PAD + (1 - (p.tokens - min) / span) * (H - PAD * 2)
      return [x, y] as const
    })
  }, [points])

  const { areaPath, segments } = useMemo(() => {
    if (coords.length < 2) return { areaPath: '', segments: [] as { d: string; dashed: boolean }[] }
    const line = smoothPath(coords)
    const area = `${line} L${coords[coords.length - 1][0].toFixed(1)},110 L${coords[0][0].toFixed(1)},110 Z`
    // Split the line into runs by zero-ness: zero runs render as a grey
    // dashed segment (original chart), the rest as the purple line.
    const segs: { d: string; dashed: boolean }[] = []
    let cur: (readonly [number, number])[] = [coords[0]]
    let curZero = points[0].tokens === 0
    for (let i = 1; i < coords.length; i++) {
      const z = points[i].tokens === 0
      if (z === curZero) {
        cur.push(coords[i])
      } else {
        segs.push({ d: smoothPath(cur), dashed: curZero })
        cur = [coords[i - 1], coords[i]]
        curZero = z
      }
    }
    segs.push({ d: smoothPath(cur), dashed: curZero })
    return { areaPath: area, segments: segs }
  }, [coords, points])

  const isEmpty = !loading && !stats

  const up = (stats?.delta_pct ?? 0) >= 0
  const hoverKey = hover != null ? `point-${hover}` : 'total'
  const hovered = hover != null ? coords[hover] : null
  const hoveredZero = hover != null && points[hover].tokens === 0

  function onMove(e: React.MouseEvent<SVGSVGElement>) {
    const rect = svgRef.current?.getBoundingClientRect()
    if (!rect || points.length < 2) return
    const ratio = (e.clientX - rect.left) / rect.width
    const idx = Math.round(ratio * (points.length - 1))
    setHover(Math.max(0, Math.min(points.length - 1, idx)))
  }

  return (
    // Original card: no border, py-3; the delta chip is purple (not
    // green/red by sign) and the value is 20px/26px/500.
    <div className="rounded-panel bg-inset px-4 py-3">
      <div className="flex items-baseline justify-between">
        <div>
          <div className="text-xs text-muted">
            {loading ? (
              <span className="inline-block w-24 animate-pulse rounded bg-skeleton">
                &nbsp;
              </span>
            ) : hover != null && points[hover] ? (
              points[hover].date
            ) : (
              'Token 总消耗'
            )}
          </div>
          <div className="mt-0.5 text-xl font-medium leading-[26px] text-ink">
            {loading ? (
              <span className="inline-block w-32 animate-pulse rounded bg-skeleton">
                &nbsp;
              </span>
            ) : isEmpty ? (
              '—'
            ) : (
              <span key={hoverKey} className="animate-number-fade inline-block">
                {formatTokens(Math.round(displayValue))}
              </span>
            )}
          </div>
        </div>
        {loading ? (
          <span className="inline-block w-14 animate-pulse rounded-full bg-skeleton px-2 py-0.5">
            &nbsp;
          </span>
        ) : isEmpty ? null : (
          <span className="flex items-center gap-0.5 rounded-full bg-delta-bg px-2 py-0.5 text-xs font-medium text-delta-ink">
            <Icon name={up ? 'chevronUp' : 'chevronDown'} size={12} />{' '}
            {Math.abs(stats?.delta_pct ?? 0).toFixed(1)}%
          </span>
        )}
      </div>
      {loading ? (
        <div
          className="mt-3 aspect-[320/110] w-full animate-pulse rounded-ctl bg-skeleton"
          aria-hidden
        />
      ) : isEmpty ? (
        <div className="mt-3 flex aspect-[320/110] w-full items-center justify-center rounded-ctl text-sm text-muted">
          暂无 Token 统计数据
        </div>
      ) : (
        <div className="relative mt-3">
          <svg
            ref={svgRef}
            viewBox="0 0 320 110"
            className="animate-chart-reveal token-chart-svg block w-full"
            role="img"
            aria-label="Token 消耗趋势图"
            onMouseMove={onMove}
            onMouseLeave={() => setHover(null)}
          >
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" style={{ stopColor: 'var(--tk-chart-line)' }} stopOpacity="0.32" />
                <stop offset="100%" style={{ stopColor: 'var(--tk-chart-line)' }} stopOpacity="0" />
              </linearGradient>
              {/* MOVEXA hatch fill: fine horizontal lines, faded out by
                  the mask below so they thin toward the baseline. */}
              <pattern id={patternId} width="4" height="4" patternUnits="userSpaceOnUse">
                <line
                  x1="0"
                  y1="0.6"
                  x2="4"
                  y2="0.6"
                  strokeWidth="1.1"
                  style={{ stroke: 'var(--tk-chart-line)' }}
                  opacity="0.55"
                />
              </pattern>
              <linearGradient id={fadeId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#fff" stopOpacity="0.9" />
                <stop offset="100%" stopColor="#fff" stopOpacity="0" />
              </linearGradient>
              <mask id={maskId}>
                <rect x="0" y="0" width="320" height="110" fill={`url(#${fadeId})`} />
              </mask>
            </defs>
            {areaPath && (
              <>
                {/* boardui: soft gradient area; movexa: hatch texture.
                    Token opacities pick one per theme. */}
                <path
                  d={areaPath}
                  fill={`url(#${gradientId})`}
                  style={{ opacity: 'var(--tk-chart-area-opacity)' }}
                />
                <path
                  d={areaPath}
                  fill={`url(#${patternId})`}
                  mask={`url(#${maskId})`}
                  style={{ opacity: 'var(--tk-chart-tex-opacity)' }}
                />
              </>
            )}
            {segments.map((s, i) => (
              <path
                key={i}
                d={s.d}
                fill="none"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray={s.dashed ? '5 5' : undefined}
                style={{ stroke: s.dashed ? 'var(--tk-chart-zero)' : 'var(--tk-chart-line)' }}
              />
            ))}
            {hovered && (
              <g>
                <line
                  x1={hovered[0]}
                  y1={6}
                  x2={hovered[0]}
                  y2={110}
                  strokeWidth="1"
                  strokeDasharray="4 4"
                  style={{ stroke: 'var(--tk-chart-zero)' }}
                />
                <circle
                  cx={hovered[0]}
                  cy={hovered[1]}
                  r={5}
                  opacity={0.3}
                  style={{ fill: 'var(--tk-chart-dot)' }}
                >
                  <animate attributeName="r" values="5;13" dur="1.4s" repeatCount="indefinite" />
                  <animate attributeName="opacity" values="0.35;0" dur="1.4s" repeatCount="indefinite" />
                </circle>
                <circle
                  cx={hovered[0]}
                  cy={hovered[1]}
                  r={5}
                  strokeWidth={3}
                  style={{
                    fill: hoveredZero ? 'var(--tk-chart-zero)' : 'var(--tk-chart-dot)',
                    stroke: 'var(--tk-inset)',
                  }}
                />
              </g>
            )}
          </svg>
          {/* Hover tooltip card (movexa): black rounded card following
              the cursor point. Token opacity hides it under boardui,
              which keeps the original header-only readout. */}
          {hovered && hover != null && points[hover] && (
            <div
              aria-hidden
              className="pointer-events-none absolute z-10 -translate-x-1/2 rounded-ctl bg-tip-bg px-2.5 py-1.5 text-tip-ink shadow-pop-2 transition-[left,top] duration-150 ease-out"
              style={{
                left: `${(hovered[0] / 320) * 100}%`,
                top: `${(hovered[1] / 110) * 100}%`,
                transform: 'translate(-50%, calc(-100% - 12px))',
                opacity: 'var(--tk-chart-tip-opacity)',
              }}
            >
              <div className="whitespace-nowrap text-[11px] opacity-60">{points[hover].date}</div>
              <div className="whitespace-nowrap text-[13px] font-semibold leading-tight">
                {formatTokens(points[hover].tokens)}
              </div>
            </div>
          )}
        </div>
      )}
      <div className="mt-1 flex justify-between text-[11px] text-muted">
        {loading ? (
          <>
            <span className="inline-block w-16 animate-pulse rounded bg-skeleton">
              &nbsp;
            </span>
            <span className="inline-block w-16 animate-pulse rounded bg-skeleton">
              &nbsp;
            </span>
          </>
        ) : stats ? (
          <>
            <span>{points[0]?.date}</span>
            <span>{points[points.length - 1]?.date}</span>
          </>
        ) : (
          <>
            <span>&nbsp;</span>
            <span>&nbsp;</span>
          </>
        )}
      </div>
    </div>
  )
}
