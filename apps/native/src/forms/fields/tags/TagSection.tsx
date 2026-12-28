import { FieldGroup, ListItem } from '@expo/ui'
import { selectable } from './selectable'

interface Props {
  chosen: readonly string[]
  onToggle: (tag: string) => void
  tags: readonly string[]
}

/** Tags to choose from. A whole section: Android gives only a section's own `ListItem`s their shape. */
export function TagSection({ chosen, onToggle, tags }: Props) {
  return (
    <FieldGroup.Section>
      {tags.map((tag) => (
        <ListItem key={tag} {...selectable(chosen.includes(tag), () => onToggle(tag))}>
          {tag}
        </ListItem>
      ))}
    </FieldGroup.Section>
  )
}
