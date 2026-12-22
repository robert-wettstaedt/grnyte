import { belowVersion } from '@grnyte/shared/app/version'
import { appError } from './v1'
import { requiredVersion } from './versions.server'

/** `app_update_required` for a build below the required version in `app_versions`; a compatibility lever only. */
export async function outdatedRefusal(sent: null | string): Promise<null | Response> {
  const minimum = await requiredVersion()
  if (minimum == null || !belowVersion(sent, minimum)) return null
  return appError(400, { code: 'app_update_required', minVersion: minimum })
}
