import { CartesianGrid, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { type TargetMetric, TARGET_METRIC_LABELS, type TimelineRow } from '../engine/types'
import { fmtInt, fmtWeek } from '../format'

interface Props {
  history: TimelineRow[]
  forecast: TimelineRow[]
  metric: TargetMetric
  targetValue: number | null
  targetPeriod: string | null
}

const key = (r: TimelineRow, m: TargetMetric) => r[m]

export function ForecastChart({ history, forecast, metric, targetValue, targetPeriod }: Props) {
  // Connect the two lines: forecast series starts at the last history point.
  const bridge = history.length ? history[history.length - 1] : undefined
  const data = [
    ...history.map((r) => ({ period: r.period, history: key(r, metric), forecast: null as number | null })),
    ...forecast.map((r, i) => ({
      period: r.period,
      history: i === 0 && bridge ? key(bridge, metric) : null,
      forecast: key(r, metric),
    })),
  ]
  // merge the bridge: put forecast value also at bridge point for a continuous line
  if (bridge && data.length > history.length) {
    data[history.length - 1] = { ...data[history.length - 1], forecast: key(bridge, metric) }
  }

  return (
    <div className="chart">
      <h3>{TARGET_METRIC_LABELS[metric]} — факт и прогноз</h3>
      <ResponsiveContainer width="100%" height={320}>
        <LineChart data={data} margin={{ top: 8, right: 16, bottom: 8, left: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
          <XAxis dataKey="period" tickFormatter={fmtWeek} minTickGap={24} fontSize={11} />
          <YAxis tickFormatter={fmtInt} width={64} fontSize={11} />
          <Tooltip formatter={(v: number) => fmtInt(v)} labelFormatter={fmtWeek} />
          <Legend />
          <Line name="Факт" dataKey="history" stroke="#1f2d5a" strokeWidth={2} dot={false} connectNulls />
          <Line name="Прогноз" dataKey="forecast" stroke="#e8821e" strokeWidth={2} strokeDasharray="5 4" dot={false} connectNulls />
          {targetValue != null && (
            <ReferenceLine y={targetValue} stroke="#2e9e5b" strokeDasharray="4 4"
              label={{ value: 'Цель', position: 'insideTopRight', fill: '#2e9e5b', fontSize: 11 }} />
          )}
          {targetPeriod && (
            <ReferenceLine x={targetPeriod} stroke="#2e9e5b" strokeOpacity={0.4} />
          )}
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
