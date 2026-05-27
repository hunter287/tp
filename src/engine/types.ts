export const COHORTS = ['0d', '1-14d', '15-30d', '31-60d', '61-180d', '181-360d', '360+d'] as const
export type Cohort = (typeof COHORTS)[number]

/** One week of parsed historical metrics. */
export interface WeekMetrics {
  weekStart: string // ISO date "2026-01-05"
  weekEnd: string
  revenue: number // выручка
  rake: number // рейк (б/а)
  pgp: number // pgp аниматоров
  otherIncome: number // другие доходы
  deposits: number
  withdrawals: number
  netDeposits: number
  registrations: number // новых регистраций
  ftdConversion: number // конверсия в FTD (fraction, e.g. 0.017)
  newRakePlayers: number // новых рейк-игроков (= FTD)
  uniqueVisitors: number // WAU уник визитёры
  activeRakePlayers: number // WAU рейк игроков (б/а)
  cohorts: Record<Cohort, number>
  bonusesIssued: number
  bonusesWagered: number
  arppu: number
}

/** Tunable scenario levers (sliders). */
export interface ScenarioParams {
  visitorGrowthPct: number // weekly growth, e.g. 0.02
  visitorToRegConversion: number // fraction
  regToFtdConversion: number // fraction (конверсия в FTD)
  cohortRetention: Record<Cohort, number> // fraction kept week-over-week
  arppu: number
  bonusWagerRate: number // % отыгранных бонусов, fraction
  pgpPerWeek: number // projected flat pgp + other income
  bonusesIssuedPerWeek: number // projected bonuses issued (for bonus cost)
  netDepositRatio: number // netDeposits / revenue, carried from history
}

export interface ForecastWeek {
  index: number
  weekStart: string
  visitors: number
  registrations: number
  ftd: number
  activeRakePlayers: number
  cohorts: Record<Cohort, number>
  revenue: number
  netDeposits: number
  bonusCost: number
}

/** A period (week or month) flattened to the metrics the dashboard charts/tables show. */
export interface TimelineRow {
  period: string // ISO week start "2026-05-18" or month "2026-05"
  kind: 'history' | 'forecast'
  visitors: number
  registrations: number
  ftd: number
  activeRakePlayers: number
  revenue: number
  netDeposits: number
  bonusCost: number
}

export type TargetMetric = 'revenue' | 'netDeposits' | 'activeRakePlayers' | 'ftd' | 'registrations'

export const TARGET_METRIC_LABELS: Record<TargetMetric, string> = {
  revenue: 'Выручка',
  netDeposits: 'Net deposits',
  activeRakePlayers: 'WAU рейк игроков',
  ftd: 'FTD (новые рейк-игроки)',
  registrations: 'Новых регистраций',
}
