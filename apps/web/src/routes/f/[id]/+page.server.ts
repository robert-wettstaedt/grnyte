import { enrichMarkdown } from '$lib/components/display/text/Markdown/enrich.server'
import { toGrade } from '$lib/entities/guidebook/attributes/grade/model/mapper'
import { hasDeletedParent } from '$lib/entities/guidebook/file/cleanup/parentDeleted.server'
import type { MediaFile } from '$lib/entities/guidebook/file/model/dto'
import { toMediaFile } from '$lib/entities/guidebook/file/model/mapper'
import { toDisplayName } from '$lib/entities/ref/displayName'
import { pinnedTx } from '$lib/infra/db/connection/pinned.server'
import { files } from '$lib/infra/db/schema/schema'
import { canDeleteFile, canEditFile } from '@grnyte/shared/entities/guidebook/file/permissions'
import { checkRegionPermission, REGION_PERMISSION_READ } from '@grnyte/shared/entities/membership/region/permissions'
import { offersRemovalChoice } from '@grnyte/shared/entities/moderation/moderation/permissions'
import { error } from '@sveltejs/kit'
import { eq } from 'drizzle-orm'
import type { PageServerLoad } from './$types'

// The single-file share page (`/f/<id>`) is reachable by anonymous visitors (see the
// authGuard allowlist). It uses the privileged `db` and does its own gating rather than a
// zero query: RLS would hide even public files from a non-member, so we can't sync them.
//
// The page renders the regular in-app media viewer (MediaStage) fed by a static global-state
// fixture, so the load hands back exactly what that component + its ShareSheet need: one
// MediaFile, the reference data for the fixture, and (signed-in only) the toolbar permissions.
// A public file is shown to anyone; a private one only to members of its region.
export const load = (async ({ locals, params }) => {
  const row = await pinnedTx((tx) =>
    tx.query.files.findFirst({
      columns: {
        areaFk: true,
        ascentFk: true,
        blockFk: true,
        bunnyStreamFk: true,
        createdAt: true,
        createdBy: true,
        height: true,
        id: true,
        path: true,
        regionFk: true,
        // The owning entity, so a delete can send the user back to it (see `parent` below).
        routeFk: true,
        visibility: true,
        width: true,
      },
      where: eq(files.id, params.id),
      with: {
        // Joined only to prove the parent is live, never rendered.
        area: { columns: { deletedAt: true } },
        ascent: {
          columns: {
            createdBy: true,
            dateTime: true,
            deletedAt: true,
            gradeFk: true,
            humidity: true,
            id: true,
            notes: true,
            rating: true,
            temperature: true,
            type: true,
          },
          with: {
            route: {
              columns: {
                deletedAt: true,
                gradeFk: true,
                id: true,
                name: true,
                rating: true,
                userGradeFk: true,
                userRating: true,
              },
            },
          },
        },
        author: {
          columns: { id: true, username: true },
          // For the reference-data fixture's grading scale when the viewer has no setting of
          // their own (anon visitors); see `gradingScale` below.
          with: { userSettings: { columns: { gradingScale: true } } },
        },
        block: { columns: { deletedAt: true } },
        // `readiness` too: this selection is explicit, and omitting it renders every shared video as
        // still being prepared.
        bunnyStream: { columns: { readiness: true, source: true } },
        route: {
          columns: {
            deletedAt: true,
            gradeFk: true,
            id: true,
            name: true,
            rating: true,
            userGradeFk: true,
            userRating: true,
          },
        },
      },
    }),
  )

  if (row == null) {
    error(404)
  }

  const isMember = checkRegionPermission(locals.userRegions, [REGION_PERMISSION_READ], row.regionFk)

  // A file with no bytes to show (still uploading, or a stray row) is a 404 to everyone.
  if (row.path.length === 0 && row.bunnyStreamFk == null) {
    error(404)
  }

  if (row.visibility !== 'public' && !isMember) {
    error(404)
  }

  if (hasDeletedParent(row)) {
    error(404)
  }

  // Not the ascent's route: a delete never stamps ascents, so the logbook still renders this photo.
  // The whole route goes though, name and grade and title: this is the one surface anyone reaches.
  // The ascent keeps its own grade, which is the climber's record rather than the removed route's.
  const liveRoute = <T extends { deletedAt: Date | null }>(route: null | T | undefined) =>
    route == null || route.deletedAt != null ? null : route

  const routeRow = row.route ?? liveRoute(row.ascent?.route) ?? null
  const ascentCreatedBy = row.ascent?.createdBy ?? undefined

  // Pre-resolve `!type:id!` reference tokens against the DB so <Markdown> renders the notes
  // without a Zero client (its Zero path only fires for the un-enriched token form). Scoped
  // to the file's region so a public share can't leak names of entities in other regions.
  const notes =
    row.ascent == null ? '' : await pinnedTx((tx) => enrichMarkdown(row.ascent?.notes ?? '', tx, row.regionFk))

  const file: MediaFile = {
    ...toMediaFile({ ...row, createdAt: new Date(row.createdAt).getTime() }),
    ascent:
      row.ascent == null
        ? undefined
        : {
            dateTime: new Date(row.ascent.dateTime).getTime(),
            gradeFk: row.ascent.gradeFk ?? undefined,
            humidity: row.ascent.humidity ?? undefined,
            id: row.ascent.id,
            notes,
            rating: row.ascent.rating ?? undefined,
            temperature: row.ascent.temperature ?? undefined,
            type: row.ascent.type,
          },
    ascentCreatedBy,
    route:
      routeRow == null
        ? undefined
        : {
            gradeFk: routeRow.userGradeFk ?? routeRow.gradeFk ?? undefined,
            id: routeRow.id,
            name: toDisplayName(routeRow.name ?? ''),
            rating: routeRow.userRating ?? routeRow.rating ?? undefined,
          },
  }

  const grades = (await pinnedTx((tx) => tx.query.grades.findMany({ orderBy: (g, { asc }) => asc(g.id) }))).map(toGrade)
  // The viewer's own scale wins; for an anon visitor (no setting) fall back to the file
  // creator's scale before the FB default, so the caption reads in the author's system.
  const gradingScale = locals.user?.userSettings?.gradingScale ?? row.author?.userSettings?.gradingScale ?? 'FB'
  const user =
    locals.user == null
      ? undefined
      : {
          id: locals.user.id,
          username: locals.user.username,
          // MediaStage renders the ascent's conditions, so hand the viewer's real unit preference
          // through; the page sets it as the override so the caption reads in their system.
          userSettings: locals.user.userSettings ?? undefined,
        }

  // The entity this file hangs on (exactly one FK is set), so a delete can navigate back to
  // it instead of home. Same precedence as deleteFile's event target.
  const parent: null | { id: number; type: 'area' | 'ascent' | 'block' | 'route' } =
    row.routeFk != null
      ? { id: row.routeFk, type: 'route' }
      : row.ascentFk != null
        ? { id: row.ascentFk, type: 'ascent' }
        : row.blockFk != null
          ? { id: row.blockFk, type: 'block' }
          : row.areaFk != null
            ? { id: row.areaFk, type: 'area' }
            : null

  // The share/delete toolbar is signed-in only; permissions (mirroring the files RLS incl.
  // the own-ascent grant) are resolved here and handed over as booleans.
  const controls =
    locals.claims == null
      ? null
      : {
          canDelete: canDeleteFile(locals.userRegions, locals.user?.id, file),
          canEdit: canEditFile(locals.userRegions, locals.user?.id, file),
          choice: offersRemovalChoice(locals.userRegions, row.regionFk, row.createdBy === locals.user?.id),
          // Only read after a delete, which a non-member cannot make, and an id like the ones below.
          parent: isMember ? parent : null,
          shareText: file.route?.name ?? '',
        }

  // Data minimization: an anonymous viewer's UI renders none of the internal ids, so the
  // payload zeroes them (region, uploader, route, ascent, ascent owner) to leak no
  // cross-file correlation handles. Members keep them for their in-app links; a signed-in
  // non-member viewing a public file is anonymous here.
  const clientFile: MediaFile = isMember
    ? file
    : {
        ...file,
        ascent: file.ascent == null ? undefined : { ...file.ascent, id: 0 },
        ascentCreatedBy: undefined,
        regionFk: 0,
        route: file.route == null ? undefined : { ...file.route, id: 0 },
        uploader:
          file.uploader == null ? undefined : { id: file.uploader.id == null ? null : 0, name: file.uploader.name },
      }

  // A member reports in the app; anyone else only through the legal channel.
  return { controls, file: clientFile, grades, gradingScale, legalReport: !isMember, user }
}) satisfies PageServerLoad
