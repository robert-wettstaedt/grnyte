import { FieldGroup, Host } from '@expo/ui'
import type { Meta, StoryObj } from '@storybook/react-native'
import { useState } from 'react'
import { toggled } from './tags'
import { TagSection } from './TagSection'

function List({ tags }: { tags: string[] }) {
  const [chosen, setChosen] = useState([tags[0]])
  return (
    <Host style={{ flex: 1 }}>
      <FieldGroup>
        <TagSection chosen={chosen} onToggle={(tag) => setChosen(toggled(chosen, tag))} tags={tags} />
      </FieldGroup>
    </Host>
  )
}

const meta = { component: List } satisfies Meta<typeof List>
export default meta
type Story = StoryObj<typeof meta>

export const Few: Story = { args: { tags: ['SD', 'benchmark', 'high'] } }
export const Many: Story = { args: { tags: Array.from({ length: 40 }, (_, i) => `Tag ${i + 1}`) } }
