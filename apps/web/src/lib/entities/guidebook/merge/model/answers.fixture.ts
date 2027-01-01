import { conflicts } from '@grnyte/shared/entities/device/mergeFields'

/** A merge pair's conflicting fields as the sheet answers them by default: the survivor's value for each. */
export function survivorAnswers(
  rows: Record<string, unknown>[],
  survivorId: number,
  sourceId: number,
  fields: string[],
) {
  const [survivor, source] = [survivorId, sourceId].map((id) => rows.find((row) => row.id === id) ?? {})
  return conflicts(survivor, source, fields).map((key) => [key, survivor[key]] as const)
}
