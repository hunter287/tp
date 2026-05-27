import { COHORTS, type Cohort, type WeekMetrics } from './types'

type Cell = string | number | null | undefined
type AOA = Cell[][]

/** Normalize a label for matching: collapse whitespace, trim, lowercase. */
function norm(v: Cell): string {
  return String(v ?? '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
}

/** Coerce a cell to a finite number, defaulting to 0. */
function num(v: Cell): number {
  if (typeof v === 'number') return Number.isFinite(v) ? v : 0
  if (typeof v === 'string') {
    const n = parseFloat(v.replace(/[%\s]/g, '').replace(',', '.'))
    return Number.isFinite(n) ? n : 0
  }
  return 0
}

const DATE_RE = /\d{4}-\d{2}-\d{2}/g

/** Maps a normalized deepest-label to a scalar WeekMetrics field. */
const LABEL_MAP: Record<string, keyof WeekMetrics> = {
  'выручка': 'revenue',
  'рейк (б/а)': 'rake',
  'pgp аниматоров': 'pgp',
  'другие доходы': 'otherIncome',
  'сумма депозитов': 'deposits',
  'сумма выводов': 'withdrawals',
  'net deposits': 'netDeposits',
  'новых регистраций': 'registrations',
  'конверсия в ftd': 'ftdConversion',
  'новых рейк-игроков (б/а)': 'newRakePlayers',
  'wau уник визитёры': 'uniqueVisitors',
  'wau рейк игроков (б/а)': 'activeRakePlayers',
  'бонусы выданы': 'bonusesIssued',
  'бонусы отыграны': 'bonusesWagered',
  'arppu': 'arppu',
}

/** Maps a normalized cohort-row label to a cohort key. */
const COHORT_MAP: Record<string, Cohort> = {
  '1) 0 days': '0d',
  '2) 1-14 days': '1-14d',
  '3) 15-30 days': '15-30d',
  '4) 31-60 days': '31-60d',
  '5) 61-180 days': '61-180d',
  '6) 181-360 days': '181-360d',
  '7) 360+ days': '360+d',
}

/** Deepest (rightmost) non-empty label cell among columns before the first week column. */
function deepestLabel(row: Cell[], firstWeekCol: number): string {
  for (let c = firstWeekCol - 1; c >= 0; c--) {
    const s = norm(row[c])
    if (s) return s
  }
  return ''
}

/**
 * Parse the `General (weekly)` sheet (as an array-of-arrays) into WeekMetrics[].
 * Week columns are detected by ISO-date headers; service columns (Diff, Var,
 * median, chart, …) are ignored because their headers contain no date. Metrics
 * are located by their label text, not by row index, so the parser survives
 * row reordering on re-export.
 */
export function parseWeeklySheet(aoa: AOA): WeekMetrics[] {
  if (!aoa.length) throw new Error('Empty sheet: no rows found')
  const header = aoa[0]

  // Detect week columns by ISO-date headers.
  const weekCols: { col: number; weekStart: string; weekEnd: string }[] = []
  for (let c = 0; c < header.length; c++) {
    const matches = String(header[c] ?? '').match(DATE_RE)
    if (matches && matches.length >= 1) {
      weekCols.push({ col: c, weekStart: matches[0], weekEnd: matches[1] ?? matches[0] })
    }
  }
  if (!weekCols.length) {
    throw new Error('No week columns found: expected ISO-date headers like "2026-01-05 - 2026-01-11"')
  }
  const firstWeekCol = weekCols[0].col

  // Locate the row for each scalar field and each cohort by label.
  const fieldRow: Partial<Record<keyof WeekMetrics, Cell[]>> = {}
  const cohortRow: Partial<Record<Cohort, Cell[]>> = {}
  for (let r = 1; r < aoa.length; r++) {
    const row = aoa[r]
    if (!row) continue
    const label = deepestLabel(row, firstWeekCol)
    if (!label) continue
    const field = LABEL_MAP[label]
    if (field && !(field in fieldRow)) fieldRow[field] = row
    const cohort = COHORT_MAP[label]
    if (cohort && !(cohort in cohortRow)) cohortRow[cohort] = row
  }

  return weekCols.map(({ col, weekStart, weekEnd }) => {
    const get = (f: keyof WeekMetrics) => num(fieldRow[f]?.[col])
    const cohorts = {} as Record<Cohort, number>
    for (const c of COHORTS) cohorts[c] = num(cohortRow[c]?.[col])
    return {
      weekStart,
      weekEnd,
      revenue: get('revenue'),
      rake: get('rake'),
      pgp: get('pgp'),
      otherIncome: get('otherIncome'),
      deposits: get('deposits'),
      withdrawals: get('withdrawals'),
      netDeposits: get('netDeposits'),
      registrations: get('registrations'),
      ftdConversion: get('ftdConversion'),
      newRakePlayers: get('newRakePlayers'),
      uniqueVisitors: get('uniqueVisitors'),
      activeRakePlayers: get('activeRakePlayers'),
      cohorts,
      bonusesIssued: get('bonusesIssued'),
      bonusesWagered: get('bonusesWagered'),
      arppu: get('arppu'),
    }
  })
}
