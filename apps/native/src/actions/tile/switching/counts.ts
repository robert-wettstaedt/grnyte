/**
 * The number on each face of a tile that switches. The hidden one shows what a press would give: Compose draws a
 * changed number some frames later, in the middle of the fade.
 */
export function counts(selected: boolean, count?: number): { off?: number; on?: number } {
  if (count === undefined) return {}
  const off = count - Number(selected)
  return { off, on: off + 1 }
}
