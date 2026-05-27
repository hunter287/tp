import { describe, it, expect } from 'vitest'
import { forecast } from './forecast'
import { goalSeek } from './goalSeek'
import { type ScenarioParams, type WeekMetrics } from './types'

const params: ScenarioParams = {
  visitorGrowthPct: 0.05,
  visitorToRegConversion: 0.5,
  regToFtdConversion: 0.02,
  cohortRetention: { '0d': 0.5, '1-14d': 0.6, '15-30d': 0.7, '31-60d': 0.8, '61-180d': 0.9, '181-360d': 0.95, '360+d': 0.98 },
  arppu: 30,
  bonusWagerRate: 0.8,
  pgpPerWeek: 1000,
  bonusesIssuedPerWeek: 500,
  netDepositRatio: 0.4,
}

const lastWeek: WeekMetrics = {
  weekStart: '2026-05-18', weekEnd: '2026-05-24',
  revenue: 0, rake: 0, pgp: 0, otherIncome: 0, deposits: 0, withdrawals: 0, netDeposits: 0,
  registrations: 0, ftdConversion: 0, newRakePlayers: 0, uniqueVisitors: 1000, activeRakePlayers: 0,
  cohorts: { '0d': 100, '1-14d': 80, '15-30d': 60, '31-60d': 50, '61-180d': 120, '181-360d': 140, '360+d': 380 },
  bonusesIssued: 0, bonusesWagered: 0, arppu: 0,
}

describe('goalSeek', () => {
  it('finds a visitor scale so the target revenue is met at the chosen week', () => {
    const target = forecast(lastWeek, params, 4, 3)[3].revenue // reachable target at scale 3
    const res = goalSeek(lastWeek, params, { metric: 'revenue', value: target, weekIndex: 3 })
    expect(res.forecast[3].revenue).toBeCloseTo(target, 0)
    expect(res.scale).toBeCloseTo(3, 1)
    expect(res.requiredVisitors).toBeGreaterThan(0)
    expect(res.requiredFtd).toBeGreaterThan(0)
    expect(res.requiredRegistrations).toBeGreaterThan(0)
  })

  it('is monotonic: a higher FTD target needs more visitors', () => {
    const a = goalSeek(lastWeek, params, { metric: 'ftd', value: 100, weekIndex: 2 })
    const b = goalSeek(lastWeek, params, { metric: 'ftd', value: 200, weekIndex: 2 })
    expect(b.requiredVisitors).toBeGreaterThan(a.requiredVisitors)
  })

  it('clamps at scale 0 when the target is below the floor (achievable without any new visitors)', () => {
    const res = goalSeek(lastWeek, params, { metric: 'revenue', value: 1, weekIndex: 2 })
    expect(res.scale).toBeCloseTo(0, 2)
  })
})
