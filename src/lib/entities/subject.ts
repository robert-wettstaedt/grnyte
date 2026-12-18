/** The entities a device can create, delete and restore. */
export type RowTable = Exclude<SubjectTable, 'topos'>
/** The entities an edit names as its subject. */
export type SubjectTable = 'areas' | 'ascents' | 'blocks' | 'routes' | 'topos'

/** A subject's one spelling, for the queue entries, the waiting gate and the page a refused edit shows on. */
export const subjectKey = (table: SubjectTable, id: number | string | undefined) => `${table}:${id}`
