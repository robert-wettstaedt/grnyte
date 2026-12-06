import { appError } from './v1'
import { requiredVersion } from './versions.server'

const VERSION = /^(\d+)\.(\d+)\.(\d+)$/

/** `app_update_required` for a build below the required version in `app_versions`; a compatibility lever only. */
export async function outdatedRefusal(sent: null | string): Promise<null | Response> {
  const minimum = await requiredVersion()
  if (minimum == null || !belowMinimum(sent, minimum)) return null
  return appError(400, { code: 'app_update_required', minVersion: minimum })
}

/** Numerically, part by part; a missing or unparseable version is below any minimum. */
function belowMinimum(sent: null | string, minimum: string): boolean {
  const have = VERSION.exec(sent ?? '')
  const need = VERSION.exec(minimum)
  if (need == null) return false
  if (have == null) return true
  for (const part of [1, 2, 3]) {
    if (Number(have[part]) !== Number(need[part])) return Number(have[part]) < Number(need[part])
  }
  return false
}
