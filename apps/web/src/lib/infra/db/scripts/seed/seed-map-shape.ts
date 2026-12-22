/**
 * Fill an empty region with a scrambled copy of real sectors, so the map can be judged at real distances.
 * FILE is what `prototypes/mobile-shell/scripts/scramble-region.mjs` writes. Never commit that file: its layout can
 * be matched against published locations. Run `seed-dev-region.ts` with the same REGION_NAME first.
 *
 * DRY RUN by default: set CONFIRM=true to commit. Dev DB only.
 */
import { readFileSync } from 'node:fs'
import { connect, runTransaction } from '../region/move/regionMove'

interface Shape {
  areas: { grades?: Record<string, number>; id: number; name: string; parent: null | number; type: string }[]
  blocks: { area: number; at: [number, number]; estimated?: boolean; id: number; name: string; routes: number }[]
  parking: { at: [number, number] }[]
}

const REGION_NAME = process.env.REGION_NAME ?? 'Prod Shape'
const { FILE } = process.env
if (!FILE) throw new Error('seed-map-shape: FILE is required')
const shape = JSON.parse(readFileSync(FILE, 'utf8')) as Shape

const sql = connect('seed-map-shape')

await runTransaction(sql, process.env.CONFIRM === 'true', async (tx) => {
  const [region] = await tx<{ createdBy: number; id: number }[]>`
    select id, created_by as "createdBy" from public.regions where name = ${REGION_NAME} limit 1`
  if (!region) throw new Error(`seed-map-shape: region "${REGION_NAME}" not found, run seed-dev-region.ts first`)
  const [used] = await tx`select 1 from public.blocks where region_fk = ${region.id} limit 1`
  if (used) throw new Error(`seed-map-shape: region "${REGION_NAME}" already has blocks`)

  const own = { created_by: region.createdBy, region_fk: region.id }
  const add = async (table: string, row: Record<string, unknown>) => {
    const [{ id }] = await tx<{ id: number }[]>`insert into ${tx(`public.${table}`)} ${tx(row)} returning id`
    return id
  }

  // The export lists parents before their sectors.
  const areaIds = new Map<number, number>()
  for (const { id, name, parent, type } of shape.areas) {
    const parentFk = parent == null ? null : areaIds.get(parent)!
    areaIds.set(id, await add('areas', { ...own, name, parent_fk: parentFk, type }))
  }

  // The file has grades per sector and only a route count per block, so a sector's grades are dealt out in turn.
  const grades = new Map(
    shape.areas.map((area) => [
      area.id,
      Object.entries(area.grades ?? {}).flatMap(([grade, n]) =>
        Array.from({ length: n }, () => (grade === 'none' ? null : Number(grade))),
      ),
    ]),
  )
  let routes = 0
  for (const [order, block] of shape.blocks.entries()) {
    const areaFk = areaIds.get(block.area)!
    const parent = shape.areas.find((area) => area.id === block.area)?.parent
    const areaFks = parent == null ? [areaFk] : [areaFk, areaIds.get(parent)!]
    const [long, lat] = block.at
    const geo = await add('geolocations', { estimated: block.estimated === true, lat, long, region_fk: region.id })
    const id = await add('blocks', { ...own, area_fk: areaFk, geolocation_fk: geo, name: block.name, order })
    await tx`update public.geolocations set block_fk = ${id} where id = ${geo}`
    for (let i = 1; i <= block.routes; i++) {
      const grade = grades.get(block.area)?.shift() ?? null
      await add('routes', {
        ...own,
        area_fks: areaFks,
        area_ids: areaFks.map((fk) => `^${fk}$`).join(','),
        block_fk: id,
        grade_fk: grade,
        name: `Route ${i}`,
        user_grade_fk: grade,
      })
      routes++
    }
  }

  // The file does not say whose parking it is: the sector of the nearest block.
  for (const { at } of shape.parking) {
    const away = (block: Shape['blocks'][number]) => Math.hypot(block.at[0] - at[0], block.at[1] - at[1])
    const nearest = shape.blocks.reduce((best, block) => (away(block) < away(best) ? block : best))
    await add('geolocations', { area_fk: areaIds.get(nearest.area)!, lat: at[1], long: at[0], region_fk: region.id })
  }
  console.log(
    `region ${region.id}: ${areaIds.size} areas, ${shape.blocks.length} blocks, ${routes} routes, ${shape.parking.length} parking`,
  )
})

await sql.end()
