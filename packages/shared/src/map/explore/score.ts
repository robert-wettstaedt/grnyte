/** How well a name matches a search, 0 (not at all) to 100 (exact), whatever the case. The reads only tell that a row
 *  matched, so a list over several kinds is ranked by this. The tiers are coarse on purpose. */
export function matchScore(name: string, query: string): number {
  const n = name.trim().toLowerCase()
  const q = query.trim().toLowerCase()

  if (q.length === 0 || n.length === 0) {
    return 0
  }
  if (n === q) {
    return 100
  }
  if (n.startsWith(q)) {
    return 80
  }
  if (n.split(/\s+/).some((word) => word.startsWith(q))) {
    return 60
  }
  if (n.includes(q)) {
    return 40
  }
  return 0
}
