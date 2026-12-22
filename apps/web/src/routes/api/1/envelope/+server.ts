import { ingestEnvelope } from '$lib/infra/logging/ingest.server'
import { json } from '@sveltejs/kit'
import type { RequestHandler } from './$types'

// The DSN's path ends in a slash, and a native client may not follow a redirect on a POST.
// fallow-ignore-next-line unused-export -- a page option Kit reads
export const trailingSlash = 'always'

// Called by native builds from the first one on (none released yet), and sent by the native SDK, so
// without `X-App-Version`. It keeps answering until `app_versions.required` passes the last build that calls it.
export const POST: RequestHandler = async ({ locals, request }) => {
  // The account comes only from the web session of a same-origin request, never from the report.
  const sameOrigin = request.headers.get('sec-fetch-site') === 'same-origin'
  const status = await ingestEnvelope(request, sameOrigin ? (locals.user?.id ?? null) : null)
  return json({}, { status })
}
