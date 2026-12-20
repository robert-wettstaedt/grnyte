/**
 * How long a comment takes to reach another member's open thread, on a production build of the PowerSync engine.
 * Reader and writer are two members of the event's region; both sign in through the form. Local stacks only.
 *
 *   MEASURE_EVENT_ID=12 MEASURE_READER_EMAIL=... MEASURE_WRITER_EMAIL=... E2E_PASSWORD=... DATABASE_URL=... \
 *     npm run measure:comments
 */
import { chromium, type Browser, type Page } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import postgres from 'postgres'

const BASE = process.env.MEASURE_BASE_URL ?? 'http://localhost:3000'
const RUNS = 3

const env = (name: string): string => {
  const value = process.env[name]
  if (!value) throw new Error(`${name} is not set`)
  return value
}

const median = (values: number[]): number => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)]!

async function main(): Promise<void> {
  const { hostname } = new URL(BASE)
  if (!['127.0.0.1', '[::1]', 'localhost'].includes(hostname)) {
    throw new Error(`${BASE} is not local: this script posts comments as real members.`)
  }
  const event = Number(env('MEASURE_EVENT_ID'))
  const password = env('E2E_PASSWORD')
  const sql = postgres(env('DATABASE_URL'), { max: 1 })
  const tag = `measure-${randomUUID()}`
  const browser = await chromium.launch()
  try {
    const reader = await signedIn(browser, env('MEASURE_READER_EMAIL'), password)
    const writer = await signedIn(browser, env('MEASURE_WRITER_EMAIL'), password)
    for (const page of [reader, writer]) {
      await page.goto(`/events/${event}`)
      await page.locator('.ProseMirror').waitFor()
    }
    const results = []
    for (let i = 0; i < RUNS; i++) {
      results.push(await run(reader, writer, `${tag} ${i}`))
      console.log(`run ${i + 1}:`, results.at(-1))
    }
    console.log(`median answer-to-shown ${median(results.map((r) => r.answerToShown))} ms`)
    console.log(`median tap-to-shown ${median(results.map((r) => r.tapToShown))} ms`)
  } finally {
    await browser.close()
    await sql`delete from public.reactions where event_fk = ${event} and body like ${tag + '%'}`
    await sql.end()
  }
}

async function run(reader: Page, writer: Page, body: string): Promise<{ answerToShown: number; tapToShown: number }> {
  await watchFor(reader, body)
  await writer.locator('.ProseMirror').click()
  await writer.keyboard.type(body)
  const answered = writer.waitForResponse(
    (r) => r.url().endsWith('/api/sync/mutate') && r.request().method() === 'POST',
  )
  const tappedAt = Date.now()
  await writer.getByRole('button', { name: 'Post' }).click()
  await answered
  const answeredAt = Date.now()
  await reader.waitForFunction(() => (window as unknown as { __shownAt?: number }).__shownAt != null, null, {
    timeout: 30_000,
  })
  const shownAt = await reader.evaluate(() => (window as unknown as { __shownAt: number }).__shownAt)
  return { answerToShown: shownAt - answeredAt, tapToShown: shownAt - tappedAt }
}

async function signedIn(browser: Browser, email: string, password: string): Promise<Page> {
  const page = await (await browser.newContext({ baseURL: BASE, serviceWorkers: 'block' })).newPage()
  await page.goto('/auth/signin?method=email')
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Sign in' }).click()
  await page.waitForURL(/\/explore/)
  return page
}

/** Stamps the first moment `text` is in the reader's DOM, on the epoch clock both pages share. */
async function watchFor(page: Page, text: string): Promise<void> {
  await page.evaluate((text) => {
    const stamp = window as unknown as { __shownAt?: number }
    stamp.__shownAt = undefined
    new MutationObserver((_, observer) => {
      if (!document.body.textContent?.includes(text)) return
      stamp.__shownAt = performance.timeOrigin + performance.now()
      observer.disconnect()
    }).observe(document.body, { characterData: true, childList: true, subtree: true })
  }, text)
}

await main()
