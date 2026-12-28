import { m } from '../../paraglide/messages'

const ROLES = new Map([
  ['owner', m.roles_owner],
  ['region_admin', m.roles_admin],
  ['region_maintainer', m.roles_maintainer],
  ['region_user', m.roles_user],
])

/** A stored role in words, or nothing for one the app does not know. */
export const roleLabel = (role: string): string | undefined => ROLES.get(role)?.()
