import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { IterationPoint } from '../types/annealing'

export function DistanceChart({ history }: { history: IterationPoint[] }) {
  return (
    <div className="sa-chart-box" role="img" aria-label="Current and best distance over iterations">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={history} margin={{ top: 10, right: 16, bottom: 18, left: 10 }}>
          <CartesianGrid vertical={false} stroke="#e7ede8" strokeDasharray="4 4" />
          <XAxis
            dataKey="iteration"
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 11 }}
            label={{ value: 'Iteration', position: 'insideBottom', offset: -10, fontSize: 12 }}
          />
          <YAxis
            width={58}
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 11 }}
            unit=" m"
            label={{ value: 'Distance (meters)', angle: -90, position: 'insideLeft', fontSize: 12 }}
          />
          <Tooltip
            labelFormatter={(iter) => `Iteration ${iter}`}
            formatter={(value) => [`${Number(value).toFixed(2)} meters`]}
          />
          <Legend verticalAlign="top" height={30} />
          <Line
            type="monotone"
            dataKey="current_distance"
            name="Current distance (meters)"
            stroke="#c98532"
            strokeWidth={1.7}
            dot={false}
            isAnimationActive={false}
          />
          <Line
            type="monotone"
            dataKey="best_distance"
            name="Best distance so far (meters)"
            stroke="#1f7a4c"
            strokeWidth={2.4}
            dot={false}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}