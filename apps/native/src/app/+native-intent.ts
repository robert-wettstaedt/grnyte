import type { NativeIntent } from 'expo-router'
import { onTab } from '../pages/onTab'

/** A route or its ascents, from the web's address or the app's own scheme. */
const ROUTE = /^(?:[\w.+-]+:)?\/*(?:[^/?#.:]*[.:][^/?#]*\/)?(routes\/[^/?#]+(?:\/ascents)?)\/?(?=[?#]|$)/

/** A region's own page, which stands in the Profile tab. */
const REGION = /^(?:[\w.+-]+:)?\/*(?:[^/?#.:]*[.:][^/?#]*\/)?regions\/(\d+)\/?(?=[?#]|$)/

/** A page that a form or the map of a block opens itself, after its own path. */
const LATER_PAGE = /(\/(?:add|edit|location|merge))\/[^?#]*/

/** From a link, a sign-in page or a later page of a form would stand there with no way back. */
export const redirectSystemPath: NonNullable<NativeIntent['redirectSystemPath']> = ({ initial, path }) => {
  // To the running app a link without a page would put the empty first page over a form that asks before it closes.
  if (!initial && /^([\w.+-]+:)?\/*([?#].*)?$/.test(path)) return null
  const route = ROUTE.exec(path)
  if (route) return onTab(`/${route[1]}${path.slice(route[0].length)}`)
  const region = REGION.exec(path)
  if (region) return `/profile/regions/${region[1]}${path.slice(region[0].length)}`
  if (!/(^|[/:])signed-out(?![\w-])/.test(path)) return path.replace(LATER_PAGE, '$1')
  return initial ? '/' : null
}
