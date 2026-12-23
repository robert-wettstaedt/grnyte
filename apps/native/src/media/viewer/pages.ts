/** Where the page on screen is among `ids`. One that went leaves its place to the next. */
export function indexOf(ids: string[], page: { id: string; index: number }): number {
  const at = ids.indexOf(page.id)
  return at >= 0 ? at : Math.max(0, Math.min(page.index, ids.length - 1))
}
