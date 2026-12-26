import type en from '#messages/en'

/** A key of the message catalogue. Each app compiles the same keys and resolves them in its own runtime. */
export type MessageKey = Exclude<keyof typeof en, '$schema'>
