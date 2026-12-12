import type { ClassifiedBed, RouteStop } from '../types/annealing'

interface RouteMapProps {
  dock: RouteStop
  beds: ClassifiedBed[]
  bestStops: RouteStop[]
}

export function RouteMap({ dock, beds, bestStops }: RouteMapProps) {
  const allPoints = [dock, ...beds]
  const xs = allPoints.map((p) => p.x)
  const ys = allPoints.map((p) => p.y)

  const rawMinX = Math.min(...xs, 0)
  const rawMaxX = Math.max(...xs, 6)
  const rawMinY = Math.min(...ys, 0)
  const rawMaxY = Math.max(...ys, 8)

  const spanX = Math.max(rawMaxX - rawMinX, 4)
  const spanY = Math.max(rawMaxY - rawMinY, 4)
  const padX = spanX * 0.16
  const padY = spanY * 0.16

  const minX = rawMinX - padX
  const maxX = rawMaxX + padX
  const minY = rawMinY - padY
  const maxY = rawMaxY + padY

  const width = 520
  const height = 380
  const margin = { top: 24, right: 24, bottom: 44, left: 52 }
  const plotW = width - margin.left - margin.right
  const plotH = height - margin.top - margin.bottom

  const toSvgX = (x: number) => margin.left + ((x - minX) / (maxX - minX)) * plotW
  const toSvgY = (y: number) => margin.top + plotH - ((y - minY) / (maxY - minY)) * plotH

  const tickCount = 5
  const xTicks = Array.from({ length: tickCount }, (_, i) => minX + ((maxX - minX) * i) / (tickCount - 1))
  const yTicks = Array.from({ length: tickCount }, (_, i) => minY + ((maxY - minY) * i) / (tickCount - 1))

  const polylinePoints = bestStops.map((stop) => `${toSvgX(stop.x)},${toSvgY(stop.y)}`).join(' ')
  const dockSvgX = toSvgX(dock.x)
  const dockSvgY = toSvgY(dock.y)

  return (
    <div className="sa-map-wrap">
      <svg
        className="sa-map-svg"
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label="Best watering route on x-y map"
      >
        <defs>
          <marker
            id="sa-route-arrow"
            viewBox="0 0 10 10"
            refX="7"
            refY="5"
            markerWidth="5"
            markerHeight="5"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 8 5 L 0 9 z" fill="#1d5f47" />
          </marker>
        </defs>

        {xTicks.map((val, idx) => {
          const sx = toSvgX(val)
          return (
            <g key={`xt-${idx}`}>
              <line x1={sx} y1={margin.top} x2={sx} y2={margin.top + plotH} stroke="#e7eee8" strokeDasharray="4 4" />
              <text x={sx} y={margin.top + plotH + 17} textAnchor="middle" className="sa-axis-tick">
                {val.toFixed(1)}
              </text>
            </g>
          )
        })}

        {yTicks.map((val, idx) => {
          const sy = toSvgY(val)
          return (
            <g key={`yt-${idx}`}>
              <line x1={margin.left} y1={sy} x2={margin.left + plotW} y2={sy} stroke="#e7eee8" strokeDasharray="4 4" />
              <text x={margin.left - 8} y={sy + 4} textAnchor="end" className="sa-axis-tick">
                {val.toFixed(1)}
              </text>
            </g>
          )
        })}

        <rect
          x={margin.left}
          y={margin.top}
          width={plotW}
          height={plotH}
          fill="none"
          stroke="#cbd9ce"
          strokeWidth={1.2}
        />

        {bestStops.length >= 2 && (
          <polyline
            points={polylinePoints}
            fill="none"
            stroke="#1f5e48"
            strokeWidth={2.6}
            strokeLinejoin="round"
            markerMid="url(#sa-route-arrow)"
          />
        )}

        {beds.map((bed) => {
          const cx = toSvgX(bed.x)
          const cy = toSvgY(bed.y)
          const isWater = bed.decision === 'Water'
          return (
            <g key={bed.bed_id}>
              {isWater ? (
                <circle cx={cx} cy={cy} r={6.5} fill="#1f7a4c" stroke="#ffffff" strokeWidth={1.8} />
              ) : (
                <polygon
                  points={`${cx},${cy - 7} ${cx + 6.5},${cy + 5.5} ${cx - 6.5},${cy + 5.5}`}
                  fill="#7b8a82"
                  stroke="#ffffff"
                  strokeWidth={1.5}
                />
              )}
              <text x={cx + 9} y={cy - 7} className="sa-point-label">
                {bed.bed_id}
              </text>
            </g>
          )
        })}

        <g>
          <rect
            x={dockSvgX - 6.5}
            y={dockSvgY - 6.5}
            width={13}
            height={13}
            rx={2}
            fill="#102b21"
            stroke="#ffffff"
            strokeWidth={1.8}
          />
          <text x={dockSvgX + 10} y={dockSvgY - 8} className="sa-point-label sa-dock-label">
            Dock (0, 0)
          </text>
        </g>

        <text x={margin.left + plotW / 2} y={height - 6} textAnchor="middle" className="sa-axis-title">
          x (m)
        </text>
        <text
          x={14}
          y={margin.top + plotH / 2}
          textAnchor="middle"
          transform={`rotate(-90 14 ${margin.top + plotH / 2})`}
          className="sa-axis-title"
        >
          y (m)
        </text>
      </svg>

      <div className="sa-map-legend" aria-label="Map legend">
        <span><i className="sa-legend-line" />Route</span>
        <span><i className="sa-legend-water" />Water</span>
        <span><i className="sa-legend-skip" />Skip</span>
        <span><i className="sa-legend-dock" />Dock</span>
      </div>
    </div>
  )
}