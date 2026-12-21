import type en from '#messages/en'

/** An error text each app resolves in its reader's language: a message key, with its parameters. Parameter names
 *  are not checked here; the web app's own `formError` is stricter. */
export const formError = (key: keyof typeof en, params?: Readonly<Record<string, unknown>>): string =>
  JSON.stringify({ message: key, params })
