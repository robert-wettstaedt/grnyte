/**
 * A sign-out in another tab sends this one to `/` through a document load. Until that load replaces it, the
 * sheet it was showing keeps its header: a header cleared on the way out reads as a broken page.
 */
import { expect, test } from '@playwright/test'
// `testAccounts`, never `testDb`: that one opens its pool at module scope.
import {
  connect,
  deleteAccountRows,
  resolveSeedUsers,
  type SeedUser,
} from '../src/lib/infra/db/connection/testAccounts'
import { removeFixture, seedFixture, type Fixture } from './fixtures'
import { adminClient, assertLocalStack, signedIn, visit } from './support'

const REGION = '__e2e_signout__'
const SECOND = 'user@grnyte.rocks'
/** Owned by this file. Settings' sign-out is global, so a seed login would end everyone's sessions. */
const PREFIX = 'e2e-signout-'

const PASSWORD = process.env.E2E_PASSWORD ?? ''

const sql = connect()
let driver: SeedUser
let fixture: Fixture

/** Every account this spec ever made, so a run that died mid-flight is cleaned up by the next. */
async function deleteTestAccounts() {
  const rows = await sql<{ id: string }[]>`select id from auth.users where email like ${`${PREFIX}%@grnyte.rocks`}`
  await deleteAccountRows(
    sql,
    rows.map((row) => row.id),
  )
  for (const row of rows) await adminClient()?.auth.admin.deleteUser(row.id)
}

test.beforeAll(async () => {
  const admin = adminClient()
  const missing = admin == null ? ['SUPABASE_SECRET_KEY in .env (this spec makes its own account)'] : []
  await assertLocalStack(await sql`select 1`.then(Boolean, () => false), PASSWORD, missing)
  await removeFixture(sql, REGION)
  await deleteTestAccounts()

  const email = `${PREFIX}${Date.now()}@grnyte.rocks`
  const created = await admin!.auth.admin.createUser({ email, email_confirm: true, password: PASSWORD })
  if (created.error != null) throw created.error
  const [{ id }] = await sql<{ id: number }[]>`
    insert into public.users (auth_user_fk, username) values (${created.data.user.id}, ${`e2e${Date.now()}`})
    returning id`
  driver = { authId: created.data.user.id, email, userId: id }

  const seeds = await resolveSeedUsers(sql, { second: SECOND })
  fixture = await seedFixture(sql, REGION, driver, seeds.second)
})

test.afterAll(async () => {
  try {
    await removeFixture(sql, REGION)
    await deleteTestAccounts()
  } finally {
    await sql.end()
  }
})

test('the routes sheet keeps its header while a sign-out in another tab sends it away', async ({ browser }) => {
  const { context, page: other } = await signedIn(browser, driver.email, PASSWORD)
  try {
    const page = await context.newPage()
    await visit(page, `/areas/${fixture.rootAreaId}/routes`)
    const heading = page.getByText('All routes', { exact: true })
    await expect(heading).toBeVisible({ timeout: 30_000 })

    // Every header text this document shows, reported out of the page: its own storage goes with it.
    const seen: string[] = []
    await page.exposeFunction('headerSeen', (text: string) => void seen.push(text))
    await heading.evaluate((title) => {
      const header = title.parentElement!
      const report = (window as unknown as { headerSeen: (text: string) => void }).headerSeen
      const record = () => report(header.innerText.trim())
      record()
      new MutationObserver(record).observe(header, { characterData: true, childList: true, subtree: true })
    })

    await visit(other, '/settings')
    await other.getByRole('button', { name: 'Sign out' }).click()
    await page.waitForURL((url) => !url.pathname.includes('/routes'), { timeout: 30_000 })

    expect(seen.length).toBeGreaterThan(0)
    expect(seen.filter((text) => !text.includes('All routes'))).toEqual([])
  } finally {
    await context.close()
  }
})
