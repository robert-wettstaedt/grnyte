import type { Refusal } from './api'

/** A callback that answers `code`, on `field` if given. */
export const refuses = (code: string, field?: string) => async (): Promise<Refusal | undefined> => ({ code, field })
/** A callback that never answers, so the screen stays busy. */
export const hangs = () => new Promise<undefined>(() => {})
export const nothing = () => {}
