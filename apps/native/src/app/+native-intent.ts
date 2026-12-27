import type { NativeIntent } from 'expo-router'

/** A page that a form opens itself, after the form's own path. */
const LATER_PAGE = /(\/(?:add|edit))\/[^?#]*/

/** From a link, a sign-in page or a later page of a form would stand there with no way back. */
export const redirectSystemPath: NonNullable<NativeIntent['redirectSystemPath']> = ({ initial, path }) => {
  // To the running app a link without a page would put the empty first page over a form that asks before it closes.
  if (!initial && /^([\w.+-]+:)?\/*([?#].*)?$/.test(path)) return null
  if (!/(^|[/:])signed-out(?![\w-])/.test(path)) return path.replace(LATER_PAGE, '$1')
  return initial ? '/' : null
}
