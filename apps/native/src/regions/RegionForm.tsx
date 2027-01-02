import { FieldGroup, ListItem } from '@expo/ui'
import { SheetForm } from '../map/sheet/SheetForm'
import { m } from '../paraglide/messages'
import { useBarInset } from '../shell/barInset'
import { ContentNotice } from '../ui/notice/ContentNotice'
import type { Member, MembersNote } from './region'
import { useRows } from './rows'

interface Props {
  /** The page is in front: a screen reader hears the notice when it appears. */
  announce?: boolean
  /** When it was created, as "3 months ago". */
  created?: string
  /** Left out while they are on their way. */
  members?: readonly Member[]
  name?: string
  /** Why there are no members to list, as a notice in their place. */
  note?: MembersNote
  owner?: string
}

/** A region's page: what it is, and who is in it. A value that is left out is still loading and shows as a grey bar.
 *  Nothing here changes anything. */
export function RegionForm({ announce, created, members, name, note, owner }: Props) {
  const rows = useRows([members, name, owner].includes(undefined))
  return (
    <SheetForm
      below={note && <ContentNotice {...note} announce={announce} testID="membersNotice" />}
      bottom={useBarInset()}
    >
      <FieldGroup.Section title={m.regions_title()}>
        <ListItem {...rows.value('regionName', name)}>{m.settings_regionName()}</ListItem>
        <ListItem {...rows.value('regionCreated', created)}>{m.regions_createdAt()}</ListItem>
        <ListItem {...rows.value('regionOwner', owner)}>{m.roles_owner()}</ListItem>
      </FieldGroup.Section>
      {/* With a notice the heading stays, so the notice reads as the members' and not the page's. */}
      <FieldGroup.Section title={m.regions_members()}>
        {!note && rows.members(members).map((row) => <ListItem key={row.testID} {...row} />)}
      </FieldGroup.Section>
    </SheetForm>
  )
}
