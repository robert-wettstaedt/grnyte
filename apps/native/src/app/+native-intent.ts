import { router, type NativeIntent } from 'expo-router'
import { onTab } from '../pages/onTab'

/** The web's address or the app's own scheme. */
const ORIGIN = /^(?:[\w.+-]+:)?\/*(?:[^/?#.:]*[.:][^/?#]*\/)?/.source

/** A route or its ascents, or a climber's page or one of its lists. */
const PAGE = new RegExp(
  `${ORIGIN}(routes/[^/?#]+(?:/ascents)?|users/\\d+(?:/list/(?:open|completed)-projects)?)/?(?=[?#]|$)`,
)

const INBOX = new RegExp(`${ORIGIN}notifications/?(?=[?#]|$)`)

/** A region's own page, which stands in the Profile tab. */
const REGION = /^(?:[\w.+-]+:)?\/*(?:[^/?#.:]*[.:][^/?#]*\/)?regions\/(\d+)\/?(?=[?#]|$)/

/** A page that a form or the map of a block opens itself, after its own path. */
const LATER_PAGE = /(\/(?:add|edit|location|merge))\/[^?#]*/

/** From a link, a sign-in page or a later page of a form would stand there with no way back. */
export const redirectSystemPath: NonNullable<NativeIntent['redirectSystemPath']> = ({ initial, path }) => {
  // To the running app a link without a page would put the empty first page over a form that asks before it closes.
  if (!initial && /^([\w.+-]+:)?\/*([?#].*)?$/.test(path)) return null
  if (INBOX.test(path)) {
    if (initial) return path.replace(INBOX, '/feed/notifications')
    // The router would put nothing below the page of a link while the feed was never opened. Back to the tabs, not over
    // what is open, so that a form asks first.
    router.dismissTo('/feed/notifications', { withAnchor: true })
    return null
  }
  const page = PAGE.exec(path)
  if (page) return onTab(`/${page[1]}${path.slice(page[0].length)}`)
  const region = REGION.exec(path)
  if (region) return `/profile/regions/${region[1]}${path.slice(region[0].length)}`
  if (!/(^|[/:])signed-out(?![\w-])/.test(path)) return path.replace(LATER_PAGE, '$1')
  return initial ? '/' : null
}
