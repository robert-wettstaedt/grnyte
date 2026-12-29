/** Run by hand with the real key, never in CI: checks one live lookup, hourly and daily answer against the
 *  app's parser, names each field it would show as unavailable and prints one row of each to read against the
 *  docs. Costs five requests of the allowance.
 *  Usage: CONDICASTER_API_KEY=... npx tsx scripts/condicaster-shape.ts */
import {
  CONDICASTER_API,
  condicasterHeaders,
  cragFields,
  dailyAnswer,
  dayFields,
  hourFields,
  hourlyAnswer,
  lookupAnswer,
} from '../apps/web/src/lib/entities/guidebook/attributes/forecast/provider/schema'

/** The forest of Fontainebleau: public, and nothing to do with any region on grnyte. */
const LOOKUP = '/crags?lat=48.4&lon=2.6&radius_km=10&limit=1'

const key = process.env.CONDICASTER_API_KEY
if (!key) {
  console.error('condicaster-shape: CONDICASTER_API_KEY is required')
  process.exit(2)
}
const headers = condicasterHeaders(key)

type Answer = typeof dailyAnswer | typeof hourlyAnswer | typeof lookupAnswer
type Row = Record<string, unknown>
let failed = false

async function ask(path: string): Promise<{ data?: Row[] }> {
  const response = await fetch(`${CONDICASTER_API}${path}`, {
    headers,
    signal: AbortSignal.timeout(10_000),
  })
  if (!response.ok) throw new Error(`${path}: HTTP ${response.status}`)
  return response.json()
}

/** The names `row` lacks: the parser reads a missing one as unavailable, so the app would stay silent about it. */
const missing = (row: Row, names: string[]) =>
  names.filter((name) => !(name in row)).map((name) => `${name}: not in the answer, which has ${Object.keys(row)}`)

const refused = (answer: Answer, body: unknown) =>
  (answer.safeParse(body).error?.issues ?? []).map((issue) => `${issue.path.join('.')}: ${issue.message}`)

function report(name: string, problems: string[]) {
  if (problems.length > 0) failed = true
  console.log([`${problems.length === 0 ? 'ok  ' : 'FAIL'}  ${name}`, ...problems].join('\n      '))
}

const found = await ask(LOOKUP)
report('lookup', [...refused(lookupAnswer, found), ...missing(found.data?.[0] ?? {}, Object.keys(cragFields.shape))])
const crag = lookupAnswer.safeParse(found).data
if (crag == null) {
  console.error('condicaster-shape: no crag to ask conditions for')
  process.exit(1)
}
const today = new Intl.DateTimeFormat('en-CA', { timeZone: crag.timezone ?? 'UTC' }).format()
const conditions = (date: string, resolution: string) =>
  ask(`/crags/${crag.id}/conditions?date=${date}&resolution=${resolution}`)

const hourly = await conditions(today, 'hourly')
report(`hourly, ${hourly.data?.length} rows`, [
  ...refused(hourlyAnswer, hourly),
  ...missing(hourly.data?.[0] ?? {}, Object.keys(hourFields.shape)),
])

// The days the app shows: one alone may have no explanation, whose keys the docs do not name.
const days: Row[] = []
for (const ahead of [0, 1, 2]) {
  const date = new Date(Date.parse(today) + ahead * 86_400_000).toISOString().slice(0, 10)
  const daily = await conditions(date, 'daily')
  const row = daily.data?.[0] ?? {}
  days.push(row)
  report(`daily ${date}`, [
    ...refused(dailyAnswer, daily),
    ...missing(row, Object.keys(dayFields.shape)),
    ...(['sunrise_at', 'sunset_at'] as const)
      .filter((name) => row[name] != null && dayFields.shape[name].parse(row[name]) == null)
      .map((name) => `${name}: not a time the app reads: ${row[name]}`),
    ...(row.explanation == null ? [] : missing(row.explanation as Row, ['reason'])),
  ])
}
if (days.every((row) => row.explanation == null)) report('explanation', ['no day has one, so its keys stay unchecked'])

const noon = hourly.data?.[Math.floor(hourly.data.length / 2)]
console.log(JSON.stringify({ daily: days, hourly: noon, lookup: found.data?.[0] }, null, 2))
process.exit(failed ? 1 : 0)
