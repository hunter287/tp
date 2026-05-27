export const fmtMoney = (n: number): string =>
  '$' + Math.round(n).toLocaleString('ru-RU')

export const fmtInt = (n: number): string => Math.round(n).toLocaleString('ru-RU')

export const fmtPct = (frac: number, digits = 2): string => (frac * 100).toFixed(digits) + '%'

/** Format an ISO date "2026-05-18" as "18 май" for compact axis labels. */
const MONTHS_SHORT = ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек']
export const fmtWeek = (iso: string): string => {
  const [, m, d] = iso.split('-')
  return `${parseInt(d, 10)} ${MONTHS_SHORT[parseInt(m, 10) - 1] ?? ''}`
}

/** Format a month key "2026-05" as "май 2026". */
export const fmtMonth = (key: string): string => {
  const [y, m] = key.split('-')
  return `${MONTHS_SHORT[parseInt(m, 10) - 1] ?? ''} ${y}`
}
