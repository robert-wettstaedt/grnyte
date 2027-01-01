interface Times {
  /** The longest wait, in ms: then it goes on, whatever the answer, also while a question is open. */
  atMost: number
  every: number
}

/** Asks `isThere` every `every` ms and calls `then` once: after a yes, a failed question or the longest wait.
 *  Returns how to stop it. */
export function waitFor(isThere: () => Promise<boolean>, then: () => void, { atMost, every }: Times) {
  let over = false
  let timer = setTimeout(() => void ask(), every)
  const stop = () => {
    over = true
    clearTimeout(timer)
    clearTimeout(last)
  }
  const end = () => {
    if (over) return
    stop()
    then()
  }
  const last = setTimeout(end, atMost)
  async function ask() {
    const there = await isThere().catch(() => true)
    if (over) return
    if (there) end()
    else timer = setTimeout(() => void ask(), every)
  }
  return stop
}
