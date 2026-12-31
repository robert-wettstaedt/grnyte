import { FieldGroup, ListItem, RNHostView, Text } from '@expo/ui'
import { climberKey } from '@grnyte/shared/entities/guidebook/route/climbers'
import { RowPlaceholders } from '../../../loading/row/RowPlaceholders'
import { m } from '../../../paraglide/messages'
import { selectable } from '../tags/selectable'
import { AddMark } from './AddMark'
import { RowNote } from './RowNote'
import type { FirstAscensionist, Row } from './rows'

interface Props {
  arriving: boolean
  groups: readonly (readonly Row[])[]
  /** How many are not shown. */
  left: number
  onToggle: (person: FirstAscensionist) => void
}

/** The people to choose from. Whole sections: Android gives only a section's own `ListItem`s their shape. */
export function RowSections({ arriving, groups, left, onToggle }: Props) {
  if (arriving) {
    return (
      <FieldGroup.Section>
        <RNHostView matchContents={{ vertical: true }}>
          <RowPlaceholders lead="avatar" lines={2} />
        </RNHostView>
      </FieldGroup.Section>
    )
  }
  const footer = left > 0 ? m.filter_firstAscensionistsMore({ count: left }) : undefined
  // While nobody is there yet, one section holds the footer.
  const sections = groups.length > 0 ? groups : [[]]
  return sections.map((rows, at) => (
    <FieldGroup.Section key={at}>
      {rows.map((row) => {
        const note = noteOf(row)
        const look = selectable(row.selected, () => onToggle(row.person))
        return (
          <ListItem
            key={climberKey(row.person)}
            {...look}
            supportingText={note && <RowNote>{note}</RowNote>}
            trailing={row.offered ? <AddMark /> : look.trailing}
          >
            {titleOf(row)}
          </ListItem>
        )
      })}
      {footer != null && at === sections.length - 1 && (
        <FieldGroup.SectionFooter>
          <Text>{footer}</Text>
        </FieldGroup.SectionFooter>
      )}
    </FieldGroup.Section>
  ))
}

function noteOf({ isMe, isNew, offered, username }: Row): string | undefined {
  if (isNew && !offered) return m.routes_form_faNewBadge()
  if (username == null) return undefined
  return isMe ? username : `@${username}`
}

function titleOf({ isMe, offered, person }: Row): string {
  if (isMe) return m.common_me()
  return offered ? m.routes_form_faAddNew({ name: person.name }) : person.name
}
