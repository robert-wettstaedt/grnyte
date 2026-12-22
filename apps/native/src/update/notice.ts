import { belowVersion } from '@grnyte/shared/app/version'

export type Notice = 'none' | 'optional' | 'required'

/**
 * Which update notice a build shows. `refusedBelow` is the minimum version of a refusal since the app started
 * (`null`: it named none); kept in memory by the caller, so it holds whatever the row on the device says.
 */
export function notice({
  build,
  refusedBelow,
  row,
}: {
  build: string
  refusedBelow?: null | string
  row: undefined | { optional: null | string; required: null | string }
}): Notice {
  if (refusedBelow !== undefined) return 'required'
  if (row?.required != null && belowVersion(build, row.required)) return 'required'
  return row?.optional != null && belowVersion(build, row.optional) ? 'optional' : 'none'
}
