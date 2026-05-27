import { COHORTS, type Cohort, type ScenarioParams, type WeekMetrics } from './types'
import { clamp, median, ratio } from './util'

const RECENT_WEEKS = 8

/**
 * Derive default scenario parameters (slider starting points) from history,
 * using the median of the last {@link RECENT_WEEKS} weeks to smooth outliers
 * (e.g. the one-off high-revenue week).
 *
 * Cohort retention is the median week-over-week ratio of each cohort's size,
 * clamped to (0, 1]. This is the self-retention used by the forecast model
 * (inter-cohort graduation is intentionally not modeled — see forecast.ts).
 * It is a heuristic starting point; the user tunes it via sliders.
 */
export function deriveBaseline(weeks: WeekMetrics[]): ScenarioParams {
  if (!weeks.length) throw new Error('Cannot derive baseline from empty history')
  const recent = weeks.slice(-RECENT_WEEKS)

  const visitorToRegConversion = median(recent.map((w) => ratio(w.registrations, w.uniqueVisitors)))
  const regToFtdConversion = median(recent.map((w) => w.ftdConversion))
  // ARPPU here is RAKE per active player (player-driven revenue), so that
  //   revenue = activeRakePlayers × arppu + pgpPerWeek
  // does not double-count pgp/other (the blended sheet ARPPU already includes
  // pgp, so we deliberately recompute it from rake alone).
  const arppu = median(recent.map((w) => ratio(w.rake, w.activeRakePlayers)))
  const pgpPerWeek = median(recent.map((w) => w.pgp + w.otherIncome))
  const bonusesIssuedPerWeek = median(recent.map((w) => w.bonusesIssued))

  const bonusWagerRate = clamp(
    median(recent.filter((w) => w.bonusesIssued > 0).map((w) => ratio(w.bonusesWagered, w.bonusesIssued))),
    0,
    1,
  )
  const netDepositRatio = median(recent.map((w) => ratio(w.netDeposits, w.revenue)))

  // Week-over-week visitor growth across recent weeks.
  const growths: number[] = []
  for (let i = 1; i < recent.length; i++) {
    growths.push(ratio(recent[i].uniqueVisitors, recent[i - 1].uniqueVisitors, 1) - 1)
  }
  const visitorGrowthPct = clamp(median(growths), -0.5, 0.5)

  // Per-cohort self-retention: median of cohort_c(t) / cohort_c(t-1), clamped (0,1].
  const cohortRetention = {} as Record<Cohort, number>
  for (const c of COHORTS) {
    const ratios: number[] = []
    for (let i = 1; i < recent.length; i++) {
      const prev = recent[i - 1].cohorts[c]
      if (prev > 0) ratios.push(recent[i].cohorts[c] / prev)
    }
    cohortRetention[c] = clamp(ratios.length ? median(ratios) : 1, 0.01, 1)
  }

  return {
    visitorGrowthPct,
    visitorToRegConversion,
    regToFtdConversion,
    cohortRetention,
    arppu,
    bonusWagerRate,
    pgpPerWeek,
    bonusesIssuedPerWeek,
    netDepositRatio,
  }
}
