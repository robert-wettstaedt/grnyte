import { connect, runTransaction } from '../move/regionMove'
/**
 * Delete all content belonging to a region. Region data has several FK cycles
 * (blocks<->geolocations, routes<->route_external_resources, external_resources
 * <->providers, files<->bunny_streams), so instead of hand-ordering deletes we
 * run inside one transaction with session_replication_role=replica (drops FK
 * enforcement for the tx) and delete every region-scoped table by region_fk.
 * The one external reference into the region (users.first_ascentionist_fk) is
 * nulled first so kept users stay valid.
 *
 * DRY RUN by default: prints what would be deleted, then ROLLS BACK. Set
 * CONFIRM=true to commit. Dev DB only.
 *
 *   REGION_ID=1        which region (default 1)
 *   CONFIRM=true       commit instead of rolling back
 *   DROP_REGION=true   also delete region_members/_invitations + the region row
 *                      (default keeps an empty region shell)
 */
import { purgeRegion } from './purgeRegion'

const sql = connect('purge-region')

const REGION_ID = Number(process.env.REGION_ID ?? 1)
const CONFIRM = process.env.CONFIRM === 'true'
const DROP_REGION = process.env.DROP_REGION === 'true'

await runTransaction(sql, CONFIRM, (tx) => purgeRegion(tx, { dropRegion: DROP_REGION, regionId: REGION_ID }))

await sql.end()
