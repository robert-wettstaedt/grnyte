import type { Meta, StoryObj } from '@storybook/react-native'
import { useState } from 'react'
import { Button } from 'react-native'
import { GroupPage } from '../../../ui/group.fixture'
import { ReferencedBy } from './ReferencedBy'
import type { Reference } from './references'

const nothing = () => undefined
const PLACES: Reference[] = [
  { id: 1, kind: 'sector', name: 'Quarry', within: undefined },
  { id: 2, kind: 'block', name: 'Moss Wall', within: 'Quarry' },
  { id: 3, kind: 'route', name: 'Arc of the roof', within: 'Moss Wall' },
]

const meta = {
  args: { onOpen: nothing, references: PLACES },
  component: ReferencedBy,
  decorators: [
    (Story) => (
      <GroupPage>
        <Story />
      </GroupPage>
    ),
  ],
} satisfies Meta<typeof ReferencedBy>
export default meta

type Story = StoryObj<typeof meta>

export const Several: Story = {}
export const One: Story = { args: { references: PLACES.slice(2) } }
export const LongNames: Story = {
  args: {
    references: [
      {
        id: 1,
        kind: 'route',
        name: 'The long way around the roof and back to the start',
        within: 'The boulders above the old quarry on the far side',
      },
      PLACES[1],
    ],
  },
}
/** The second one goes and comes back. */
export const Changing: Story = {
  render: function Changing({ references, ...args }) {
    const [gone, setGone] = useState(false)
    return (
      <>
        <ReferencedBy {...args} references={gone ? references.filter((_, index) => index !== 1) : references} />
        <Button onPress={() => setGone(!gone)} testID="change" title={gone ? 'Add' : 'Remove'} />
      </>
    )
  },
}
