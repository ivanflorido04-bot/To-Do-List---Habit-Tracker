import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'

const PAD = { top: 14, right: 40, bottom: 28, left: 6 }
const TIP_GAP = 14

// Curva monótona (Fritsch–Carlson): suave y sin pasarse de 0–100 %
function monotonePath(pts) {
  const n = pts.length
  if (n === 0) return ''
  if (n === 1) return `M${pts[0][0]},${pts[0][1]}`
  const dx = []
  const m = []
  for (let i = 0; i < n - 1; i++) {
    dx[i] = pts[i + 1][0] - pts[i][0]
    // Sin anchura (el gráfico aún se está midiendo) no se puede trazar una curva
    if (!(dx[i] > 0)) return ''
    m[i] = (pts[i + 1][1] - pts[i][1]) / dx[i]
  }
  const t = [m[0]]
  for (let i = 1; i < n - 1; i++) t[i] = m[i - 1] * m[i] <= 0 ? 0 : (m[i - 1] + m[i]) / 2
  t[n - 1] = m[n - 2]
  for (let i = 0; i < n - 1; i++) {
    if (m[i] === 0) {
      t[i] = 0
      t[i + 1] = 0
      continue
    }
    const a = t[i] / m[i]
    const b = t[i + 1] / m[i]
    const s = a * a + b * b
    if (s > 9) {
      const k = 3 / Math.sqrt(s)
      t[i] = k * a * m[i]
      t[i + 1] = k * b * m[i]
    }
  }
  let d = `M${pts[0][0]},${pts[0][1]}`
  for (let i = 0; i < n - 1; i++) {
    const h = dx[i] / 3
    d += `C${pts[i][0] + h},${pts[i][1] + t[i] * h} ${pts[i + 1][0] - h},${pts[i + 1][1] - t[i + 1] * h} ${pts[i + 1][0]},${pts[i + 1][1]}`
  }
  return d
}

// Tramos continuos con dato
function runs(values, x, y) {
  const out = []
  let cur = []
  values.forEach((v, i) => {
    if (v == null) {
      if (cur.length) out.push(cur)
      cur = []
    } else cur.push([x(i), y(v)])
  })
  if (cur.length) out.push(cur)
  return out
}

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

function Plot({ data, x, y, bottom, clipId, glowId, gradId, animate }) {
  const curRuns = runs(data.current, x, y)
  const prevRuns = runs(data.previous, x, y)
  const linePaths = curRuns.map(monotonePath)
  const areaPaths = curRuns
    .filter((r) => r.length > 1)
    .map((r) => `${monotonePath(r)}L${r[r.length - 1][0]},${bottom}L${r[0][0]},${bottom}Z`)
  const last = curRuns.length ? curRuns[curRuns.length - 1].at(-1) : null

  return (
    <g>
      <clipPath id={clipId}>
        <rect x="0" y="0" width={animate ? 0 : '100%'} height="100%">
          {animate && (
            <animate attributeName="width" from="0" to={x.width} dur="1.6s" fill="freeze" calcMode="spline" keyTimes="0;1" keySplines="0.22 1 0.36 1" />
          )}
        </rect>
      </clipPath>
      <g clipPath={`url(#${clipId})`}>
        {prevRuns.map((r, i) => (
          <path key={`p${i}`} className="chart-prev" d={monotonePath(r)} />
        ))}
        {areaPaths.map((d, i) => (
          <path key={`a${i}`} className="chart-area" d={d} fill={`url(#${gradId})`} />
        ))}
        {linePaths.map((d, i) => (
          <path key={`g${i}`} className="chart-glow" d={d} filter={`url(#${glowId})`} />
        ))}
        {linePaths.map((d, i) => (
          <path key={`l${i}`} className="chart-line" d={d} />
        ))}
      </g>
      {last && (
        <g className="chart-end" style={{ animationDelay: animate ? '1.3s' : '0s' }}>
          <circle cx={last[0]} cy={last[1]} r="9" className="chart-end-halo" />
          <circle cx={last[0]} cy={last[1]} r="4" className="chart-end-dot" />
        </g>
      )}
    </g>
  )
}

/**
 * Gráfico de líneas reutilizable.
 * data: { current: (number|null)[], previous: (number|null)[], ticks: string[], highlight?: number }
 * animKey: al cambiar, la curva se vuelve a dibujar y la anterior se desvanece.
 */
export default function LineChart({ data, animKey, renderTooltip, ariaLabel }) {
  const wrapRef = useRef(null)
  const [size, setSize] = useState({ width: 0, height: 0 })
  const { width, height } = size
  const [hover, setHover] = useState(null)
  const [ghost, setGhost] = useState(null)
  const lastRef = useRef({ data, animKey })
  const uid = useId().replace(/:/g, '')
  const tipRef = useRef(null)
  const [tipH, setTipH] = useState(84)

  useLayoutEffect(() => {
    const el = wrapRef.current
    if (!el) return
    const measure = () => {
      const r = el.getBoundingClientRect()
      setSize((s) => (s.width === Math.round(r.width) && s.height === Math.round(r.height) ? s : { width: Math.round(r.width), height: Math.round(r.height) }))
    }
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    measure()
    return () => ro.disconnect()
  }, [])

  // Al cambiar de periodo o modo, la curva anterior se desvanece debajo de la nueva
  useEffect(() => {
    const prev = lastRef.current
    if (prev.animKey !== animKey) {
      setGhost(prev)
      setHover(null)
      const t = setTimeout(() => setGhost(null), 700)
      lastRef.current = { data, animKey }
      return () => clearTimeout(t)
    }
    lastRef.current = { data, animKey }
  }, [animKey, data])

  const n = Math.max(data.current.length, 2)
  const innerW = Math.max(0, width - PAD.left - PAD.right)
  const innerH = Math.max(0, height - PAD.top - PAD.bottom)
  const bottom = PAD.top + innerH
  const x = (i) => PAD.left + (i / (n - 1)) * innerW
  x.width = width
  const y = (v) => PAD.top + (1 - v / 100) * innerH
  const animate = !prefersReducedMotion()

  const ghostN = ghost ? Math.max(ghost.data.current.length, 2) : n
  const gx = (i) => PAD.left + (i / (ghostN - 1)) * innerW
  gx.width = width

  const indexFromX = (clientX) => {
    const rect = wrapRef.current.getBoundingClientRect()
    const i = Math.round(((clientX - rect.left - PAD.left) / innerW) * (n - 1))
    return Math.max(0, Math.min(data.current.length - 1, i))
  }
  const hasValue = (i) => data.current[i] != null || data.previous[i] != null
  const onMove = (e) => {
    const i = indexFromX(e.clientX)
    setHover(hasValue(i) ? i : null)
  }
  const onKey = (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
    e.preventDefault()
    const step = e.key === 'ArrowRight' ? 1 : -1
    let i = hover ?? (step > 0 ? -1 : data.current.length)
    do i += step
    while (i >= 0 && i < data.current.length && !hasValue(i))
    if (i >= 0 && i < data.current.length) setHover(i)
  }

  const hx = hover != null ? x(hover) : 0
  const tipLeft = Math.max(90, Math.min(width - 90, hx))

  // El tooltip se coloca junto al punto: encima si cabe, si no, debajo
  const pointsY = hover != null ? [data.current[hover], data.previous[hover]].filter((v) => v != null).map(y) : []
  const topY = pointsY.length ? Math.min(...pointsY) : PAD.top
  const bottomY = pointsY.length ? Math.max(...pointsY) : PAD.top
  const placeBelow = topY - TIP_GAP - tipH < 0
  const tipTop = placeBelow ? Math.min(bottomY + TIP_GAP, height - tipH) : topY - TIP_GAP - tipH

  useLayoutEffect(() => {
    if (hover != null && tipRef.current) setTipH(tipRef.current.offsetHeight)
  }, [hover])

  return (
    <div
      ref={wrapRef}
      className="chart"
      tabIndex={0}
      role="img"
      aria-label={ariaLabel}
      onPointerMove={onMove}
      onPointerDown={onMove}
      onPointerLeave={(e) => e.pointerType === 'mouse' && setHover(null)}
      onBlur={() => setHover(null)}
      onKeyDown={onKey}
    >
      {innerW > 24 && innerH > 24 && (
        <svg width={width} height={height} aria-hidden="true">
          <defs>
            <linearGradient id={`grad-${uid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" className="chart-grad-top" />
              <stop offset="100%" className="chart-grad-bottom" />
            </linearGradient>
            <filter id={`glow-${uid}`} x="-10%" y="-50%" width="120%" height="200%">
              <feGaussianBlur stdDeviation="6" />
            </filter>
          </defs>

          {/* Rejilla casi invisible */}
          {[0, 50, 100].map((v) => (
            <g key={v}>
              <line className="chart-grid" x1={PAD.left} x2={PAD.left + innerW} y1={y(v)} y2={y(v)} />
              <text className="chart-ylabel" x={width - 4} y={y(v) + 4} textAnchor="end">
                {v}%
              </text>
            </g>
          ))}

          {/* Etiquetas del eje X */}
          {data.ticks.map((t, i) =>
            t ? (
              <text
                key={i}
                className={`chart-xlabel ${i === data.highlight ? 'is-today' : ''} ${i === hover ? 'is-hover' : ''}`}
                x={x(i)}
                y={height - 8}
                textAnchor={i === 0 ? 'start' : i === data.ticks.length - 1 ? 'end' : 'middle'}
              >
                {t}
              </text>
            ) : null,
          )}

          {ghost && (
            <g className="chart-ghost">
              <Plot data={ghost.data} x={gx} y={y} bottom={bottom} clipId={`gc-${uid}`} glowId={`glow-${uid}`} gradId={`grad-${uid}`} animate={false} />
            </g>
          )}
          <g key={animKey} className="chart-plot">
            <Plot data={data} x={x} y={y} bottom={bottom} clipId={`c-${uid}-${animKey}`} glowId={`glow-${uid}`} gradId={`grad-${uid}`} animate={animate} />
          </g>

          {/* Marcador al pasar el cursor */}
          <g className={`chart-hover ${hover != null ? 'is-visible' : ''}`}>
            {hover != null && (
              <>
                <line className="chart-hairline" x1={hx} x2={hx} y1={PAD.top} y2={bottom} />
                {data.previous[hover] != null && <circle className="chart-hover-prev" cx={hx} cy={y(data.previous[hover])} r="4" />}
                {data.current[hover] != null && <circle className="chart-hover-dot" cx={hx} cy={y(data.current[hover])} r="5.5" />}
              </>
            )}
          </g>
        </svg>
      )}

      <div
        ref={tipRef}
        className={`chart-tooltip ${hover != null ? 'is-visible' : ''} ${placeBelow ? 'is-below' : ''}`}
        style={{ left: tipLeft, top: tipTop }}
        aria-live="polite"
      >
        {hover != null && renderTooltip?.(hover)}
      </div>
    </div>
  )
}
