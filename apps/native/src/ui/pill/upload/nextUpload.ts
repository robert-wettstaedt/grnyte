/** The upload after a count of `left` changes, `total` being the most it held since it was last empty. */
export function nextUpload(total: number, left: number): { done: number; total: number } {
  if (left === 0) return { done: 0, total: 0 }
  const most = Math.max(total, left)
  return { done: most - left + 1, total: most }
}
