import { DASH } from '@grnyte/shared/entities/guidebook/grade/label'
import type { Shown } from '../numbers/numbers'

/** What stands in a number's place: nothing while it, or what its text needs, is on its way. */
export function figureText<T>(shown: Shown<T>, format: (value: T) => string | undefined): string | undefined {
  if (shown === 'arriving') return undefined
  return shown === 'unavailable' ? DASH : format(shown.value)
}
