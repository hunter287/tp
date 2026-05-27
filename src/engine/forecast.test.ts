import { describe, it, expect } from 'vitest'
import { forecast } from './forecast'
import { COHORTS, type ScenarioParams, type WeekMetrics } from './types'

const params: ScenarioParams = {
  visitorGrowthPct: 0.1,
  visitorToRegConversion: 0.5,
  regToFtdConversion: 0.02,
  cohortRetention: { '0d': 0.5, '1-14d': 0.5, '15-30d': 0.5, '31-60d': 0.5, '61-180d': 0.5, '181-360d': 0.5, '360+d': 0.5 },
  arppu: 30,
  bonusWagerRate: 0.8,
  pgpPerWeek: 1000,
  bonusesIssuedPerWeek: 500,
  netDepositRatio: 0.4,
}

const lastWeek: WeekMetrics = {
  weekStart: '2026-05-18',
  weekEnd: '2026-05-24',
  revenue: 0, rake: 0, pgp: 0, otherIncome: 0, deposits: 0, withdrawals: 0, netDeposits: 0,
  registrations: 0, ftdConversion: 0, newRakePlayers: 0, uniqueVisitors: 1000, activeRakePlayers: 0,
  cohorts: { '0d': 100, '1-14d': 80, '15-30d': 60, '31-60d': 50, '61-180d': 120, '181-360d': 140, '360+d': 380 },
  bonusesIssued: 0, bonusesWagered: 0, arppu: 0,
}

describe('forecast', () => {
  it('returns the requested number of weeks with advancing dates', () => {
    const out = forecast(lastWeek, params, 4)
    expect(out).toHaveLength(4)
    expect(out[0].weekStart).toBe('2026-05-25')
    expect(out[1].weekStart).toBe('2026-06-01')
  })

  it('week 0 funnel chains from last historical visitors', () => {
    const out = forecast(lastWeek, params, 1)
    expect(out[0].visitors).toBeCloseTo(1000 * 1.1)
    expect(out[0].registrations).toBeCloseTo(out[0].visitors * params.visitorToRegConversion)
    expect(out[0].ftd).toBeCloseTo(out[0].registrations * params.regToFtdConversion)
  })

  it('0d cohort equals new FTD; other cohorts decay by retention', () => {
    const out = forecast(lastWeek, params, 1)
    expect(out[0].cohorts['0d']).toBeCloseTo(out[0].ftd)
    expect(out[0].cohorts['360+d']).toBeCloseTo(lastWeek.cohorts['360+d'] * 0.5)
  })

  it('active base equals the sum of cohorts', () => {
    const out = forecast(lastWeek, params, 1)
    const sum = COHORTS.reduce((a, c) => a + out[0].cohorts[c], 0)
    expect(out[0].activeRakePlayers).toBeCloseTo(sum)
  })

  it('revenue = activeRakePlayers × arppu + pgpPerWeek', () => {
    const out = forecast(lastWeek, params, 1)
    expect(out[0].revenue).toBeCloseTo(out[0].activeRakePlayers * params.arppu + params.pgpPerWeek)
    expect(out[0].netDeposits).toBeCloseTo(out[0].revenue * params.netDepositRatio)
    expect(out[0].bonusCost).toBeCloseTo(500 * (1 - 0.8))
  })
})
