import { m } from '../../paraglide/messages'

/** Empty only while the name is on its way. `membersSynced`: everyone the device may hold has arrived, so who is still
 *  missing left the region. */
export const personName = (id: null | number, username: null | string | undefined, membersSynced: boolean): string =>
  id == null ? m.profile_deleted() : (username ?? (membersSynced ? m.profile_unknown() : ''))
