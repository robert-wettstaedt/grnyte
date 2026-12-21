/**
 * A count in few glyphs: 1100 as "1.1K". English in every language, since German abbreviates nothing below a million.
 * By hand, because Hermes on iOS lacks `notation: 'compact'`.
 */
export function formatCompactCount(count: number): string {
  if (count < 1000) {
    return String(count)
  }
  // Rounds before it divides by ten: 1.15 is not exact in binary, so `toFixed(1)` would give 1.1.
  const thousands = Math.round(count / 100) / 10
  // shortcut: no "B", so a billion reads "1000M"; add it if a count ever gets there.
  return thousands < 1000 ? `${thousands}K` : `${Math.round(count / 100_000) / 10}M`
}
