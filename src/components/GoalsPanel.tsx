import { type GoalSeekResult } from '../engine/goalSeek'
import { type TargetMetric, TARGET_METRIC_LABELS } from '../engine/types'
import { fmtInt, fmtMoney, fmtWeek } from '../format'

interface Props {
  metric: TargetMetric
  value: number
  weekIndex: number
  weekDates: { index: number; iso: string }[]
  projectedValue: number
  goalSeek: GoalSeekResult | null
  projectedDrivers: { visitors: number; registrations: number; ftd: number }
  onMetricChange: (m: TargetMetric) => void
  onValueChange: (v: number) => void
  onWeekChange: (i: number) => void
}

const isMoney = (m: TargetMetric) => m === 'revenue' || m === 'netDeposits'
const fmtMetric = (m: TargetMetric, n: number) => (isMoney(m) ? fmtMoney(n) : fmtInt(n))

export function GoalsPanel({
  metric, value, weekIndex, weekDates, projectedValue, goalSeek, projectedDrivers,
  onMetricChange, onValueChange, onWeekChange,
}: Props) {
  const gap = projectedValue - value
  const reached = gap >= 0
  const hasTarget = value > 0

  return (
    <div className="panel goals">
      <h2>Цель</h2>
      <div className="goal-form">
        <label>
          Метрика
          <select value={metric} onChange={(e) => onMetricChange(e.target.value as TargetMetric)}>
            {(Object.keys(TARGET_METRIC_LABELS) as TargetMetric[]).map((m) => (
              <option key={m} value={m}>{TARGET_METRIC_LABELS[m]}</option>
            ))}
          </select>
        </label>
        <label>
          Цель ({isMoney(metric) ? '$' : 'шт'})
          <input type="number" min={0} value={value || ''} onChange={(e) => onValueChange(parseFloat(e.target.value) || 0)} />
        </label>
        <label>
          К неделе
          <select value={weekIndex} onChange={(e) => onWeekChange(parseInt(e.target.value, 10))}>
            {weekDates.map((w) => (
              <option key={w.index} value={w.index}>{fmtWeek(w.iso)}</option>
            ))}
          </select>
        </label>
      </div>

      {hasTarget && (
        <div className="goal-results">
          <div className="kpi">
            <span>Прогноз при текущих рычагах</span>
            <strong>{fmtMetric(metric, projectedValue)}</strong>
          </div>
          <div className={`kpi gap ${reached ? 'ok' : 'short'}`}>
            <span>{reached ? 'Цель достигается, запас' : 'Не хватает'}</span>
            <strong>{fmtMetric(metric, Math.abs(gap))}</strong>
          </div>

          {goalSeek && (
            <div className="required">
              <h3>Чтобы достичь цели нужно (к выбранной неделе)</h3>
              <table>
                <thead>
                  <tr><th>Драйвер</th><th>Нужно</th><th>Прогноз сейчас</th></tr>
                </thead>
                <tbody>
                  <tr><td>Визитёры / нед</td><td>{fmtInt(goalSeek.requiredVisitors)}</td><td>{fmtInt(projectedDrivers.visitors)}</td></tr>
                  <tr><td>Регистрации / нед</td><td>{fmtInt(goalSeek.requiredRegistrations)}</td><td>{fmtInt(projectedDrivers.registrations)}</td></tr>
                  <tr><td>FTD / нед</td><td>{fmtInt(goalSeek.requiredFtd)}</td><td>{fmtInt(projectedDrivers.ftd)}</td></tr>
                </tbody>
              </table>
              <p className="hint">
                При текущих конверсиях масштаб входа воронки ×{goalSeek.scale.toFixed(2)} относительно последней
                фактической недели.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
