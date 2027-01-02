import type { Meta, StoryObj } from '@storybook/react-native'
import { membersNote, type Member } from './region'
import { RegionForm } from './RegionForm'

const meta = { component: RegionForm } satisfies Meta<typeof RegionForm>
export default meta
type Story = StoryObj<typeof meta>

const region = { created: '3 months ago', name: 'Zillertal', owner: 'Mara' }
const members: Member[] = [
  { id: 3, name: 'anton', role: 'Maintainer' },
  { id: 2, name: 'Mara', role: 'Owner' },
  { id: 1, invitedBy: 'Mara', name: 'Zoe', role: 'User' },
]

/** The three roles, and a member whom another one invited. */
export const Roles: Story = { args: { ...region, members } }
/** Names that do not fit on a line, to look at with the largest text. */
export const LongNames: Story = {
  args: {
    created: '11 months ago',
    members: [
      {
        id: 1,
        invitedBy: 'Maximiliane von Hohenzollern-Sigmaringen',
        name: 'Bartholomäus Oberhuber-Kreuzeder',
        role: 'Maintainer',
      },
    ],
    name: 'Fränkische Schweiz und Nördlicher Frankenjura',
    owner: 'Maximiliane von Hohenzollern-Sigmaringen',
  },
}
/** A device's first sync: the region is here, the others are on their way. */
export const MembersOnTheirWay: Story = { args: { ...region, members: undefined, owner: undefined } }
/** Opened by a link before the region itself has arrived. */
export const Loading: Story = { args: {} }
/** The first sync stopped before the members, and there is no connection. */
export const MembersNotDownloaded: Story = {
  args: { ...region, members: [], note: membersNote('notDownloaded', () => {}) },
}
export const MembersFailed: Story = { args: { ...region, members: [], note: membersNote('failed', () => {}) } }
/** More seats than a region starts with: Android builds every row at once. */
export const FortyMembers: Story = {
  args: {
    ...region,
    members: Array.from({ length: 40 }, (_, id) => ({
      id,
      name: `Climber ${id + 1}`,
      role: id === 0 ? 'Owner' : 'User',
    })),
  },
}
