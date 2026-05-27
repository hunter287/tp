import { COHORTS, type Cohort, type ForecastWeek, type ScenarioParams, type WeekMetrics } from './types'
import { isoAddWeeks } from './util'

/**
 * Project `nWeeks` forward from the last historical week using scenario params.
 *
 * Funnel per week:
 *   visitors(t)     = visitors(t-1) × (1 + visitorGrowthPct)
 *   registrations   = visitors × visitorToRegConversion
 *   ftd             = registrations × regToFtdConversion
 *
 * Active base (self-retention cohort model; inter-cohort graduation NOT modeled):
 *   cohort '0d'(t)  = ftd(t)                              (new depositors)
 *   cohort c(t)     = cohort c(t-1) × retention[c]        (c ≠ '0d')
 *   activeBase      = Σ cohorts
 *
 * Revenue = activeBase × arppu + pgpPerWeek
 * netDeposits = revenue × netDepositRatio   (ratio carried from history)
 * bonusCost   = bonusesIssuedPerWeek × (1 − bonusWagerRate)
 *
 * An optional `visitorScale` multiplies the seed visitor count — used by the
 * goal-seek solver to find the funnel size that hits a target.
 */
export function forecast(
  lastWeek: WeekMetrics,
  params: ScenarioParams,
  nWeeks: number,
  visitorScale = 1,
): ForecastWeek[] {
  const out: ForecastWeek[] = []
  let prevVisitors = lastWeek.uniqueVisitors * visitorScale
  let prevCohorts: Record<Cohort, number> = { ...lastWeek.cohorts }

  for (let i = 0; i < nWeeks; i++) {
    const visitors = prevVisitors * (1 + params.visitorGrowthPct)
    const registrations = visitors * params.visitorToRegConversion
    const ftd = registrations * params.regToFtdConversion

    const cohorts = {} as Record<Cohort, number>
    for (const c of COHORTS) {
      cohorts[c] = c === '0d' ? ftd : prevCohorts[c] * params.cohortRetention[c]
    }
    const activeRakePlayers = COHORTS.reduce((a, c) => a + cohorts[c], 0)

    const revenue = activeRakePlayers * params.arppu + params.pgpPerWeek
    const netDeposits = revenue * params.netDepositRatio
    const bonusCost = params.bonusesIssuedPerWeek * (1 - params.bonusWagerRate)

    out.push({
      index: i,
      weekStart: isoAddWeeks(lastWeek.weekStart, i + 1),
      visitors,
      registrations,
      ftd,
      activeRakePlayers,
      cohorts,
      revenue,
      netDeposits,
      bonusCost,
    })

    prevVisitors = visitors
    prevCohorts = cohorts
  }
  return out
}
