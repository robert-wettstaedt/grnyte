/** Up to 400 kB each. */
export const KEPT = 20

/** Finished ones only: a snapshot without a network fails on iOS and never ends on Android. */
const pictures = new Map<string, string>()

/** Shows the picture of `key`, at once if there is one, or once `take` has made it (`fresh`). */
export function load(key: string, take: () => Promise<string>, show: (uri: string, fresh: boolean) => void) {
  const kept = pictures.get(key)
  if (kept != null) return show(kept, false)
  take().then(
    (uri) => {
      pictures.set(key, uri)
      const [oldest] = pictures.keys()
      if (pictures.size > KEPT) pictures.delete(oldest)
      show(uri, true)
    },
    // The ground stays, and the next connection asks again.
    () => undefined,
  )
}
