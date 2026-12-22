/** One announcement for a screen, however many of its placeholders become visible. */
export function announceOnce(announce: () => void): () => void {
  let done = false
  return () => {
    if (done) return
    done = true
    announce()
  }
}
