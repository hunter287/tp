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
