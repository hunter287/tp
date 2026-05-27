import { describe, it, expect } from 'vitest'
import { parseWeeklySheet } from './parse'
import { SAMPLE_AOA } from './__fixtures__/sample'

describe('parseWeeklySheet', () => {
  it('extracts weeks with correct values and stops at service columns', () => {
    const weeks = parseWeeklySheet(SAMPLE_AOA)
    expect(weeks).toHaveLength(2)
    expect(weeks[0].weekStart).toBe('2026-01-05')
    expect(weeks[0].weekEnd).toBe('2026-01-11')
    expect(weeks[0].revenue).toBe(36100.4)
    expect(weeks[0].registrations).toBe(12741)
    expect(weeks[0].ftdConversion).toBeCloseTo(0.017, 3)
    expect(weeks[0].newRakePlayers).toBe(216)
    expect(weeks[0].uniqueVisitors).toBe(21970)
    expect(weeks[0].cohorts['0d']).toBe(142)
    expect(weeks[0].cohorts['360+d']).toBe(387)
    expect(weeks[0].arppu).toBeCloseTo(34.58, 1)
  })

  it('does not confuse "WAU рейк игроков (б/а)" with the "(б/а, б/fd)" row', () => {
    const w = parseWeeklySheet(SAMPLE_AOA)[0]
    expect(w.activeRakePlayers).toBe(1044) // not 751
  })

  it('validates funnel identity: registrations × ftdConversion ≈ newRakePlayers', () => {
    const w = parseWeeklySheet(SAMPLE_AOA)[0]
    expect(w.registrations * w.ftdConversion).toBeCloseTo(w.newRakePlayers, 0)
  })

  it('throws a clear error when no week columns are found', () => {
    expect(() => parseWeeklySheet([['just', 'labels', 'no', 'dates']])).toThrow(/week/i)
  })
})
