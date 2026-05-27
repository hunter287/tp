import { describe, it, expect } from 'vitest'
import { deriveBaseline } from './baseline'
import { parseWeeklySheet } from './parse'
import { SAMPLE_AOA } from './__fixtures__/sample'
import { COHORTS } from './types'

describe('deriveBaseline', () => {
  const weeks = parseWeeklySheet(SAMPLE_AOA)
  const p = deriveBaseline(weeks)

  it('derives positive funnel conversions', () => {
    expect(p.regToFtdConversion).toBeGreaterThan(0)
    expect(p.visitorToRegConversion).toBeCloseTo(weeks[0].registrations / weeks[0].uniqueVisitors, 1)
  })

  it('keeps cohort retention in (0, 1]', () => {
    for (const c of COHORTS) {
      expect(p.cohortRetention[c]).toBeGreaterThan(0)
      expect(p.cohortRetention[c]).toBeLessThanOrEqual(1)
    }
  })

  it('uses RAKE-based ARPPU (not blended sheet ARPPU) to avoid double-counting pgp', () => {
    // blended sheet ARPPU ≈ revenue/active ≈ 34.6; rake-based ≈ rake/active ≈ 17.6
    const blendedArppu = weeks[0].revenue / weeks[0].activeRakePlayers // ≈ 34.6
    const rakeArppu = weeks[0].rake / weeks[0].activeRakePlayers // ≈ 17.6
    expect(p.arppu).toBeGreaterThan(rakeArppu * 0.8)
    expect(p.arppu).toBeLessThan(blendedArppu * 0.8) // strictly below the blended figure
  })

  it('derives sensible revenue + bonus params', () => {
    expect(p.arppu).toBeGreaterThan(0)
    expect(p.bonusWagerRate).toBeGreaterThanOrEqual(0)
    expect(p.bonusWagerRate).toBeLessThanOrEqual(1)
    expect(p.pgpPerWeek).toBeGreaterThan(0)
  })

  it('clamps visitor growth to a sane band', () => {
    expect(p.visitorGrowthPct).toBeGreaterThanOrEqual(-0.5)
    expect(p.visitorGrowthPct).toBeLessThanOrEqual(0.5)
  })
})
