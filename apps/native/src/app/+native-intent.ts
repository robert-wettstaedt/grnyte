import type { NativeIntent } from 'expo-router'

/** The sign-in pages open from the app itself only: from a link, a page would stand there with no way back. */
export const redirectSystemPath: NonNullable<NativeIntent['redirectSystemPath']> = ({ initial, path }) => {
  if (!/(^|[/:])signed-out(?![\w-])/.test(path)) return path
  return initial ? '/' : null
}
