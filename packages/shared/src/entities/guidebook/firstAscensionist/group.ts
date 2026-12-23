import { nameCollator } from '#i18n/collator'

/**
 * One climber for a picker, collapsed across regions: first ascensionists are
 * region-scoped, so the same person has a row per region.
 */
export interface FirstAscensionistGroup {
  /** Every row id this climber owns, selected and cleared together. */
  ids: number[]
  name: string
  /** Set when any of the rows is linked to a registered user. */
  userFk: number | undefined
}

/** Collapses the region-scoped rows into one entry per climber, sorted by name. */
export function groupFirstAscensionists(
  firstAscensionists: readonly { id: number; name: string; userFk: number | undefined }[],
  locale: string,
): FirstAscensionistGroup[] {
  const byName = new Map<string, FirstAscensionistGroup>()

  for (const fa of firstAscensionists) {
    const key = fa.name.trim().toLowerCase()
    const group = byName.get(key)

    if (group == null) {
      byName.set(key, { ids: [fa.id], name: fa.name, userFk: fa.userFk })
    } else {
      group.ids.push(fa.id)
      group.userFk ??= fa.userFk
    }
  }

  const collator = nameCollator(locale)
  return [...byName.values()].sort((a, b) => collator.compare(a.name, b.name))
}
