/**
 * A tap on the map moves the camera only as far as the sheet makes it, and closing the sheet or
 * going back leaves it there. The parts are unit tested; only the whole path shows a map that still
 * jumps, because the tap, the route's claim and the restored view all move the same camera.
 */
import { ENTITY_FOCUS_ZOOM } from '@grnyte/shared/map/tiers'
import { expect, test, type BrowserContext, type Page } from '@playwright/test'
import { connect, resolveSeedUsers } from '../src/lib/infra/db/connection/testAccounts'
import { removeFixture, seedFixture, type Fixture } from './fixtures'
import { assertLocalStack, signedIn, visit } from './support'

const REGION = '__e2e_map_tap__'
const DRIVER = 'maintainer@grnyte.rocks'
const SECOND = 'user@grnyte.rocks'
const PASSWORD = process.env.E2E_PASSWORD ?? ''
/** The sheet opens over the lower three quarters. */
const SHEET_SHARE = 0.75

const sql = connect()

let context: BrowserContext
let fixture: Fixture
let page: Page

interface View {
  center: [number, number]
  zoom: number
}

const savedView = () =>
  page.evaluate(() => (history.state?.['sveltekit:states'] as undefined | { mapView?: unknown })?.mapView) as Promise<
    undefined | View
  >

/** The view once the map has stopped: the same answer twice, longer apart than any move takes. */
async function restingView(): Promise<View> {
  let last: undefined | View
  await expect(async () => {
    const before = await savedView()
    await page.waitForTimeout(500)
    last = await savedView()
    expect(last).toBeDefined()
    expect(last).toEqual(before)
  }).toPass()
  return last!
}

const worldY = (lat: number) => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)) / (2 * Math.PI)

/** Where a place is on the map, in pixels from its top left corner. */
async function pixelOf(view: View, lat: number, long: number) {
  const { height, width, x, y } = (await page.locator('.ol-viewport').boundingBox())!
  const world = 256 * 2 ** view.zoom
  return {
    x: x + width / 2 + ((long - view.center[1]) / 360) * world,
    y: y + height / 2 - (worldY(lat) - worldY(view.center[0])) * world,
  }
}

test.describe.configure({ mode: 'serial' })

test.beforeAll(async ({ browser }) => {
  const answered = await sql`select 1`.catch(() => null)
  await assertLocalStack(answered != null, PASSWORD)
  const { driver, second } = await resolveSeedUsers(sql, { driver: DRIVER, second: SECOND })
  fixture = await seedFixture(sql, REGION, driver, second)
  ;({ context, page } = await signedIn(browser, DRIVER, PASSWORD))
  await page.setViewportSize({ height: 667, width: 375 })
})

test.afterAll(async () => {
  try {
    await removeFixture(sql, REGION)
  } finally {
    await context?.close()
    await sql.end()
  }
})

for (const way of ['the close control', 'going back'] as const) {
  test(`a tap slides a covered block into view, and ${way} leaves the map there`, async () => {
    const [{ lat, long }] = await sql<{ lat: number; long: number }[]>`
      select lat, long from public.geolocations where block_fk = ${fixture.alphaBlockId}`
    const blockUrl = new RegExp(`/blocks/${fixture.alphaBlockId}$`)

    // A list or link frames the block, which leaves the map at block zoom.
    await visit(page, `/blocks/${fixture.alphaBlockId}`)
    // The map rests on its opening view until the block has synced.
    await expect.poll(async () => (await savedView())?.zoom).toBe(ENTITY_FOCUS_ZOOM)
    const opened = await restingView()
    await page.getByRole('button', { name: 'Close' }).first().click()
    await expect(page).toHaveURL(/\/explore/)

    // Drag it down to where the sheet will open.
    const framed = await pixelOf(await restingViewOrLast(opened), lat, long)
    await page.mouse.move(100, 200)
    await page.mouse.down()
    await page.mouse.move(100, 200 + (450 - framed.y), { steps: 10 })
    await page.waitForTimeout(200)
    await page.mouse.up()
    const before = await restingView()
    const covered = await pixelOf(before, lat, long)
    expect(covered.y, 'the sheet will cover the block').toBeGreaterThan(667 * (1 - SHEET_SHARE))

    await page.mouse.click(covered.x, covered.y)
    await expect(page).toHaveURL(blockUrl)
    const after = await restingView()
    expect(after.zoom, 'a tap never zooms in').toBe(before.zoom)
    const shown = await pixelOf(after, lat, long)
    expect(shown.y, 'the block is clear of the sheet').toBeLessThan(667 * (1 - SHEET_SHARE))
    expect(shown.y, 'and of the search bar once the sheet has closed').toBeGreaterThan(64)

    if (way === 'going back') await page.goBack()
    else await page.getByRole('button', { name: 'Close' }).first().click()
    await expect(page).toHaveURL(/\/explore/)
    expect(await pixelOf(await restingViewOrLast(after), lat, long)).toEqual(shown)

    await page.getByRole('link', { name: 'Feed' }).first().click()
    await expect(page).toHaveURL(/\/feed/)
    await page.goBack()
    await expect(page).toHaveURL(/\/explore/)
    const returned = await pixelOf(await restingView(), lat, long)
    expect(returned.y, 'the map is where the reader left it').toBeCloseTo(shown.y, 0)
  })
}

/** An entry nothing has saved on yet holds no view: the map did not move, so the last one stands. */
async function restingViewOrLast(last: View): Promise<View> {
  await page.waitForTimeout(1000)
  return (await savedView()) ?? last
}
