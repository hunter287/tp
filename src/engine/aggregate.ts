import { type ForecastWeek, type TimelineRow, type WeekMetrics } from './types'

/** Project a historical week onto the shared timeline shape. */
export function weekToTimeline(w: WeekMetrics): TimelineRow {
  return {
    period: w.weekStart,
    kind: 'history',
    visitors: w.uniqueVisitors,
    registrations: w.registrations,
    ftd: w.newRakePlayers,
    activeRakePlayers: w.activeRakePlayers,
    revenue: w.revenue,
    netDeposits: w.netDeposits,
    // Historical bonus cost = issued minus wagered (the unwagered giveaway).
    bonusCost: Math.max(0, w.bonusesIssued - w.bonusesWagered),
  }
}

/** Project a forecast week onto the shared timeline shape. */
export function forecastToTimeline(f: ForecastWeek): TimelineRow {
  return {
    period: f.weekStart,
    kind: 'forecast',
    visitors: f.visitors,
    registrations: f.registrations,
    ftd: f.ftd,
    activeRakePlayers: f.activeRakePlayers,
    revenue: f.revenue,
    netDeposits: f.netDeposits,
    bonusCost: f.bonusCost,
  }
}

const FLOWS = ['visitors', 'registrations', 'ftd', 'revenue', 'netDeposits', 'bonusCost'] as const
const STOCKS = ['activeRakePlayers'] as const

/**
 * Aggregate weekly timeline rows into calendar months (YYYY-MM).
 * Flow metrics (visitors, registrations, ftd, revenue, netDeposits) are summed;
 * stock metrics (activeRakePlayers) are averaged. A month is tagged 'forecast'
 * if it contains any forecast week. Output is chronological.
 */
export function toMonthly(rows: TimelineRow[]): TimelineRow[] {
  const groups = new Map<string, TimelineRow[]>()
  for (const r of rows) {
    const key = r.period.slice(0, 7)
    const arr = groups.get(key)
    if (arr) arr.push(r)
    else groups.set(key, [r])
  }

  return [...groups.keys()]
    .sort()
    .map((key) => {
      const members = groups.get(key)!
      const agg: TimelineRow = {
        period: key,
        kind: members.some((m) => m.kind === 'forecast') ? 'forecast' : 'history',
        visitors: 0, registrations: 0, ftd: 0, activeRakePlayers: 0, revenue: 0, netDeposits: 0, bonusCost: 0,
      }
      for (const f of FLOWS) agg[f] = members.reduce((a, m) => a + m[f], 0)
      for (const s of STOCKS) agg[s] = members.reduce((a, m) => a + m[s], 0) / members.length
      return agg
    })
}
