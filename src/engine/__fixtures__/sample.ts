/**
 * Minimal AOA (array-of-arrays) mirroring the real `General (weekly)` sheet:
 * - hierarchical labels in columns A–D (indices 0–3)
 * - empty spacer column E (index 4)
 * - two week columns F, G (indices 5, 6) with authentic values from the real file
 * - a `Diff -1` service column (index 7) the parser must ignore
 *
 * Values for weeks 2026-01-05 and 2026-01-12 are copied verbatim from the source.
 */
type Cell = string | number | null
const E: Cell = null

// row helper: label at given column index, two week values, plus a service value
function row(labelCol: number, label: string, w1: Cell, w2: Cell): Cell[] {
  const r: Cell[] = [E, E, E, E, E, E, E, 0 /* Diff -1 */]
  r[labelCol] = label
  r[5] = w1
  r[6] = w2
  return r
}

export const SAMPLE_AOA: Cell[][] = [
  // header
  [E, E, E, E, E, '2026-01-05 -\n2026-01-11', '2026-01-12 -\n2026-01-18', 'Diff -1'],
  row(0, 'выручка', 36100.4, 39092.24),
  row(1, 'рейк (б/а)', 18385.46, 22884.67),
  row(2, 'холдем', 15563.66, 20375.8), // breakdown — must be ignored
  row(1, 'pgp аниматоров', 17253.84, 15800.67),
  row(1, 'другие доходы', 461.1, 406.9),
  row(0, 'сумма депозитов', 67795.64, 68045.77),
  row(0, 'сумма выводов', 49261.86, 36070.56),
  row(0, 'net deposits', 18533.78, 31975.21),
  row(0, 'новых регистраций', 12741, 9891),
  row(0, 'всего рейк игроков (б/а)', 85571, 85758),
  row(0, 'новых рейк-игроков (б/а)', 216, 187),
  row(0, 'конверсия в FTD', 0.0169531434, 0.01890607623),
  row(0, 'WAU уник визитёры', 21970, 17438),
  row(0, 'WAU рейк игроков (б/а)', 1044, 1066),
  row(1, '1) 0 days', 142, 115),
  row(1, '2) 1-14 days', 151, 162),
  row(1, '3) 15-30 days', 45, 52),
  row(1, '4) 31-60 days', 46, 39),
  row(1, '5) 61-180 days', 128, 163),
  row(1, '6) 181-360 days', 145, 153),
  row(1, '7) 360+ days', 387, 382),
  row(0, 'Бонусы выданы', 1408, 25031.69),
  row(0, 'Бонусы отыграны', 1195.75, 14925.2),
  row(0, 'WAU рейк игроков (б/а, б/fd)', 751, 789), // near-duplicate label — must NOT match activeRakePlayers
  row(0, 'ARPPU', 34.5789272, 36.67189493),
]
