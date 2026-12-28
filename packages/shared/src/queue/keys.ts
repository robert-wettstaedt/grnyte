/** The entities a device can create, delete and restore. */
export type RowTable = Exclude<SubjectTable, 'topos'>
/** The entities an edit names as its subject. */
export type SubjectTable = 'areas' | 'ascents' | 'blocks' | 'routes' | 'topos'

/** A subject's one spelling, for the queue entries, the waiting gate and the page a refused edit shows on. */
export const subjectKey = (table: SubjectTable, id: number | string | undefined) => `${table}:${id}`

/** A row as a move, merge or reorder places it; a refused one refuses the later ones on the same row. */
export const placeKey = (table: SubjectTable, id: number | string | undefined) => `${subjectKey(table, id)}:place`

/** The subject a place key names, so a row whose move is queued does not wait for the server either. */
export const placedSubject = (key: string) => key.replace(/:place$/, '')

/** Whether `subjects` (`queuedSubjects`) name this row. A row made on the device goes by its `uuid`, and its create by the uuid alone. */
export function namesRow(
  subjects: readonly string[],
  table: SubjectTable,
  id: number | string | undefined,
  uuid?: string,
): boolean {
  const keys = uuid == null ? [subjectKey(table, id)] : [subjectKey(table, id), subjectKey(table, uuid), uuid]
  return keys.some((key) => subjects.includes(key))
}
