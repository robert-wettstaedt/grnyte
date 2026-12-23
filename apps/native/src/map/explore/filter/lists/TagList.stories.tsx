import type { Meta, StoryObj } from '@storybook/react-native'
import { useState } from 'react'
import { NO_FILTER } from '../../state'
import { toggleTag } from '../edit'
import { TagList } from './TagList'

function List({ tags }: { tags: string[] }) {
  const [draft, setDraft] = useState(() => toggleTag(NO_FILTER, tags[0]))
  return <TagList draft={draft} onChange={setDraft} tags={tags} />
}

const meta = { component: List } satisfies Meta<typeof List>
export default meta
type Story = StoryObj<typeof meta>

export const Few: Story = { args: { tags: ['SD', 'benchmark', 'high'] } }
export const Many: Story = { args: { tags: Array.from({ length: 40 }, (_, i) => `Tag ${i + 1}`) } }
