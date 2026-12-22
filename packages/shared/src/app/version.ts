const VERSION = /^(\d+)\.(\d+)\.(\d+)$/

/** Numerically, part by part; a missing or unparseable `have` is below any version. */
export function belowVersion(have: null | string, need: string): boolean {
  const h = VERSION.exec(have ?? '')
  const n = VERSION.exec(need)
  if (n == null) return false
  if (h == null) return true
  for (const part of [1, 2, 3]) {
    if (Number(h[part]) !== Number(n[part])) return Number(h[part]) < Number(n[part])
  }
  return false
}
