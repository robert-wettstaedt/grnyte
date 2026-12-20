import type { RemovableKind } from '$lib/entities/moderation/moderation/model/dto'
import { mutators } from '$lib/sync/mutators'
import { write } from '$lib/sync/write'
import type { FileReportInput } from '../model/dto'

export const fileReport = (input: FileReportInput) => write(mutators.reports.file(input))

export const dismissReports = (kind: RemovableKind, id: string) => write(mutators.reports.dismiss({ id, kind }))
