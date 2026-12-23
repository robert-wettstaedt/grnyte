import type { Meta, StoryObj } from '@storybook/react-native'
import { useState } from 'react'
import { NO_FILTER } from '../../state'
import { toggleClimber } from '../edit'
import { ClimberList } from './ClimberList'

const climbers = (count: number) =>
  Array.from({ length: count }, (_, i) => ({ ids: [i + 1], name: `Climber ${i + 1}`, userFk: i === 0 ? 7 : undefined }))

function List({ count, search = '' }: { count: number; search?: string }) {
  const [draft, setDraft] = useState(() => toggleClimber(NO_FILTER, climbers(count)[1]))
  return <ClimberList climbers={climbers(count)} draft={draft} me={7} onChange={setDraft} search={search} />
}

const meta = { component: List } satisfies Meta<typeof List>
export default meta
type Story = StoryObj<typeof meta>

export const Few: Story = { args: { count: 3 } }
export const Many: Story = { args: { count: 40 } }
export const Nobody: Story = { args: { count: 40, search: 'xyz' } }
