/**
 * Caches an Intl formatter per locale: building one costs ~30 times a use, and a screen of relative times
 * formats again on every clock tick. By locale, because an app can switch its language while it runs.
 */
export const perLocale = <T>(create: (locale: string) => T): ((locale: string) => T) => {
  const cache = new Map<string, T>()
  return (locale) => {
    const cached = cache.get(locale)
    if (cached != null) {
      return cached
    }
    const created = create(locale)
    cache.set(locale, created)
    return created
  }
}
