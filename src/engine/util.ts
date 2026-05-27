/** Median of a numeric list. Returns 0 for an empty list. */
export function median(xs: number[]): number {
  const v = xs.filter((x) => Number.isFinite(x)).slice().sort((a, b) => a - b)
  if (!v.length) return 0
  const mid = Math.floor(v.length / 2)
  return v.length % 2 ? v[mid] : (v[mid - 1] + v[mid]) / 2
}

/** Clamp x into [lo, hi]. */
export function clamp(x: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, x))
}

/** Safe ratio a/b, returns fallback when b is 0 or inputs are not finite. */
export function ratio(a: number, b: number, fallback = 0): number {
  if (!Number.isFinite(a) || !Number.isFinite(b) || b === 0) return fallback
  return a / b
}
