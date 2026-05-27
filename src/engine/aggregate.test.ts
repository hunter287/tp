import { describe, it, expect } from 'vitest'
import { toMonthly, weekToTimeline, forecastToTimeline } from './aggregate'
import { type TimelineRow, type WeekMetrics, type ForecastWeek } from './types'

const mk = (period: string, revenue: number, ftd: number, active: number): TimelineRow => ({
  period, kind: 'history', visitors: 0, registrations: 0, ftd, activeRakePlayers: active, revenue, netDeposits: 0, bonusCost: 0,
})

describe('toMonthly', () => {
  it('sums flows and averages stocks within a calendar month', () => {
    const rows: TimelineRow[] = [
      mk('2026-01-05', 100, 10, 1000),
      mk('2026-01-12', 200, 20, 2000),
      mk('2026-02-02', 50, 5, 500),
    ]
    const m = toMonthly(rows)
    expect(m).toHaveLength(2)
    expect(m[0].period).toBe('2026-01')
    expect(m[0].revenue).toBe(300) // flow: summed
    expect(m[0].ftd).toBe(30)
    expect(m[0].activeRakePlayers).toBe(1500) // stock: averaged
    expect(m[1].revenue).toBe(50)
  })

  it('keeps months in chronological order', () => {
    const rows = [mk('2026-03-02', 1, 1, 1), mk('2026-01-05', 1, 1, 1)]
    expect(toMonthly(rows).map((r) => r.period)).toEqual(['2026-01', '2026-03'])
  })
})

describe('timeline mappers', () => {
  it('maps a WeekMetrics to a history timeline row', () => {
    const w = { weekStart: '2026-05-18', revenue: 5, uniqueVisitors: 9, registrations: 4, newRakePlayers: 3, activeRakePlayers: 8, netDeposits: 2 } as WeekMetrics
    const r = weekToTimeline(w)
    expect(r).toMatchObject({ period: '2026-05-18', kind: 'history', revenue: 5, visitors: 9, ftd: 3 })
  })

  it('maps a ForecastWeek to a forecast timeline row', () => {
    const f = { weekStart: '2026-06-01', revenue: 7, visitors: 11, registrations: 6, ftd: 2, activeRakePlayers: 9, netDeposits: 3 } as ForecastWeek
    const r = forecastToTimeline(f)
    expect(r).toMatchObject({ period: '2026-06-01', kind: 'forecast', revenue: 7, visitors: 11, ftd: 2 })
  })
})
