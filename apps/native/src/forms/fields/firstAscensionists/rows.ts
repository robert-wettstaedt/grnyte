import { climberKey } from '@grnyte/shared/entities/guidebook/route/climbers'
import { nameCollator } from '@grnyte/shared/i18n/collator'
import type { ReadAnswer } from '@grnyte/shared/markdown/unresolved'

/** As the route's save takes it. */
export interface FirstAscensionist {
  name: string
  userFk?: null | number
}

export interface Row {
  isMe: boolean
  /** Nobody in the region has this name. */
  isNew: boolean
  /** Not in the list yet: a tap adds the name. */
  offered: boolean
  person: FirstAscensionist
  selected: boolean
  username?: string
}

export interface Source {
  /** Whether `region` is complete. */
  answer: ReadAnswer
  me?: { id: number; username: string }
  region: readonly RegionFirstAscensionist[]
}

/** What tells who is the same person. */
interface Known extends Pick<Source, 'me' | 'region'> {
  /** Who was chosen when the page opened. */
  opened: readonly FirstAscensionist[]
}

type RegionFirstAscensionist = FirstAscensionist & { username?: string }

const LIMIT = 30
const SHORTEST = 2

/** The page's rows. `kept` stands on top without a search: who was chosen when the page opened or the search last changed. */
export function rowsOf({
  answer,
  kept,
  locale,
  me,
  meWord,
  opened,
  region,
  search,
  value,
}: Known & {
  answer: ReadAnswer
  kept: readonly FirstAscensionist[]
  locale: string
  meWord: string
  search: string
  value: readonly FirstAscensionist[]
}): { groups: Row[][]; left: number } {
  const { isReader, keyOf, reader } = identify({ me, opened, region })
  const known = byKey<RegionFirstAscensionist>(reader ? [reader, ...region] : region, keyOf)
  const inOrder = [...known.values()].sort(
    (a, b) => Number(isReader(b)) - Number(isReader(a)) || nameCollator(locale).compare(a.name, b.name),
  )
  // Those added come last, where their name was offered: a tap moves no row.
  const people = byKey<RegionFirstAscensionist>([...inOrder, ...kept, ...value], keyOf)
  const chosen = new Set(value.map(keyOf))
  const onTop = new Set(kept.map(keyOf))
  const toRow = (person: RegionFirstAscensionist, offered = false): Row => ({
    isMe: isReader(person),
    isNew: answer === 'answered' && !known.has(keyOf(person)),
    offered,
    person: { name: person.name, userFk: person.userFk },
    selected: chosen.has(keyOf(person)),
    username: person.username,
  })

  const name = search.trim()
  const term = name.toLowerCase()
  const top = term === '' ? [...onTop].flatMap((key) => people.get(key) ?? []) : []
  const found = [...people.values()].filter((person) =>
    term === ''
      ? !onTop.has(keyOf(person))
      : climberKey(person).includes(term) ||
        person.username?.toLowerCase().includes(term) ||
        (isReader(person) && meWord.toLowerCase().startsWith(term)),
  )
  // Whoever is on top without a search stays past the limit too: taken off, they would vanish under the finger.
  const shown = found.filter((person, at) => at < LIMIT || chosen.has(keyOf(person)) || onTop.has(keyOf(person)))
  const rows = shown.map((person) => toRow(person))
  const isFree = ![meWord, me?.username].some((word) => word?.toLowerCase() === term) && !people.has(term)
  if (answer !== 'arriving' && name.length >= SHORTEST && isFree) rows.push(toRow({ name }, true))
  return {
    groups: [top.map((person) => toRow(person)), rows].filter((group) => group.length > 0),
    left: found.length - shown.length,
  }
}

export function toggled(
  value: readonly FirstAscensionist[],
  person: FirstAscensionist,
  source: Known,
): FirstAscensionist[] {
  const { keyOf } = identify(source)
  const others = value.filter((other) => keyOf(other) !== keyOf(person))
  return others.length < value.length ? others : [...value, { name: person.name, userFk: person.userFk }]
}

/** The first of each. */
function byKey<T>(people: readonly T[], keyOf: (person: T) => string): Map<string, T> {
  const found = new Map<string, T>()
  for (const person of people) if (!found.has(keyOf(person))) found.set(keyOf(person), person)
  return found
}

/** Who is the same person, as for the save: by name, and only the reader by their account too. */
function identify({ me, opened, region }: Known) {
  const isReader = ({ userFk }: FirstAscensionist) => me != null && userFk === me.id
  // The name the region or the route has for them: under another one the save would take the route's link off.
  const reader = me && {
    name: (region.find(isReader) ?? opened.find(isReader))?.name ?? me.username,
    userFk: me.id,
    username: me.username,
  }
  const keyOf = (person: FirstAscensionist) => climberKey(reader != null && isReader(person) ? reader : person)
  return { isReader, keyOf, reader }
}
