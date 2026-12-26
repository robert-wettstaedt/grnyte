/** Where to scroll so that a row stands a fifth below the top bar, never past either end of the content. */
export function landing(
  { content, row, view }: { content: number; row: number; view: number },
  bars: { bottom: number; top: number },
): number {
  const wanted = row - bars.top - 0.2 * (view - bars.top - bars.bottom)
  return Math.max(-bars.top, Math.min(wanted, content - view + bars.bottom))
}
