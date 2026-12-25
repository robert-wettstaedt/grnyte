import type { NativeIntent } from 'expo-router'

/** The sign-in pages open from the app itself only: from a link, a page would stand there with no way back. */
export const redirectSystemPath: NonNullable<NativeIntent['redirectSystemPath']> = ({ initial, path }) => {
  // To the running app a link without a page would put the empty first page over a form that asks before it closes.
  if (!initial && /^([\w.+-]+:)?\/*([?#].*)?$/.test(path)) return null
  if (!/(^|[/:])signed-out(?![\w-])/.test(path)) return path
  return initial ? '/' : null
}
