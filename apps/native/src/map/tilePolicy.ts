/** Room for the tiles a person has looked at. No offline pack is ever made: the provider forbids bulk fetching. */
const CACHE_BYTES = 200 * 1024 * 1024

/** The same on every device, and nothing a browser sends: the tile provider blocks apps it cannot tell apart. */
export const userAgent = (version: string) => `grnyte/${version} (+https://grnyte.rocks)`

/** Call before the first map mounts. The manager is MapLibre's, passed in so this loads in Node. */
export function nameApp(
  requests: { addHeader: (options: { id: string; name: string; value: string }) => unknown },
  version: string,
) {
  // No `match`: region layers and glyphs name the app too.
  requests.addHeader({ id: 'user-agent', name: 'User-Agent', value: userAgent(version) })
}

/** Call before the first map mounts: from its first stored tile MapLibre evicts down to its own 50 MB. */
// Returns a retry for a map's load event: Android rejects a call made before MapLibre has started.
export function sizeCache(cache: { setMaximumAmbientCacheSize: (bytes: number) => Promise<unknown> }) {
  // A cache that stays at its default size still shows the map.
  const attempt = () =>
    cache.setMaximumAmbientCacheSize(CACHE_BYTES).then(
      () => true,
      () => false,
    )
  let done = attempt()
  return () => {
    done = done.then((ok) => ok || attempt())
  }
}
