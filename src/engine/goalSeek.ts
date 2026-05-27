import { forecast } from './forecast'
import { type ForecastWeek, type ScenarioParams, type TargetMetric, type WeekMetrics } from './types'

export interface GoalSpec {
  metric: TargetMetric
  value: number
  weekIndex: number // 0-based index into the forecast horizon
}

export interface GoalSeekResult {
  forecast: ForecastWeek[]
  scale: number // visitor-input multiplier that hits the target
  requiredVisitors: number
  requiredRegistrations: number
  requiredFtd: number
}

export function metricAt(week: ForecastWeek, metric: TargetMetric): number {
  switch (metric) {
    case 'revenue': return week.revenue
    case 'netDeposits': return week.netDeposits
    case 'activeRakePlayers': return week.activeRakePlayers
    case 'ftd': return week.ftd
    case 'registrations': return week.registrations
  }
}

/**
 * Solve for the visitor-input scale that makes `metric` reach `value` at
 * `weekIndex`. All supported metrics are monotonically non-decreasing in the
 * visitor scale, so bisection converges. If the target is below the value
 * reachable at scale 0 (the historical-cohort floor), returns scale 0.
 */
export function goalSeek(lastWeek: WeekMetrics, params: ScenarioParams, goal: GoalSpec): GoalSeekResult {
  const n = goal.weekIndex + 1
  const valueAtScale = (scale: number) => metricAt(forecast(lastWeek, params, n, scale)[goal.weekIndex], goal.metric)

  let lo = 0
  if (valueAtScale(lo) >= goal.value) {
    return buildResult(lastWeek, params, n, 0, goal.weekIndex)
  }

  // Expand the upper bound until it exceeds the target (or we give up).
  let hi = 1
  let guard = 0
  while (valueAtScale(hi) < goal.value && guard < 60) {
    hi *= 2
    guard++
  }

  // Bisection.
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2
    if (valueAtScale(mid) < goal.value) lo = mid
    else hi = mid
    if ((hi - lo) / Math.max(hi, 1e-9) < 1e-5) break
  }
  return buildResult(lastWeek, params, n, hi, goal.weekIndex)
}

function buildResult(
  lastWeek: WeekMetrics,
  params: ScenarioParams,
  n: number,
  scale: number,
  weekIndex: number,
): GoalSeekResult {
  const fc = forecast(lastWeek, params, n, scale)
  const w = fc[weekIndex]
  return {
    forecast: fc,
    scale,
    requiredVisitors: w.visitors,
    requiredRegistrations: w.registrations,
    requiredFtd: w.ftd,
  }
}
