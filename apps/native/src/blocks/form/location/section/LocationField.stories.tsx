import type { Meta, StoryObj } from '@storybook/react-native'
import { useState } from 'react'
import type { Spot } from '../../../../forms/edit/edited'
import { FormBody } from '../../../../forms/FormBody'
import { withMedia } from '../../../../media/stories.fixture'
import { LocationField } from './LocationField'

const SPOT: Spot = { estimated: false, lat: 47.9959, long: 7.8522 }
const nothing = () => undefined

const meta = {
  args: { at: SPOT, locating: false, onChange: nothing, onLocate: nothing, onPick: nothing },
  component: LocationField,
  decorators: [withMedia],
  // The rows work, as in the form.
  render: function Render(args) {
    const [at, setAt] = useState(args.at)
    return (
      <FormBody busy={false} moves={at == null ? 0 : 1}>
        <LocationField
          {...args}
          at={at}
          moves
          onChange={setAt}
          onLocate={() => setAt(SPOT)}
          onPick={() => setAt(SPOT)}
        />
      </FormBody>
    )
  },
} satisfies Meta<typeof LocationField>

export default meta
type Story = StoryObj<typeof meta>

export const Set: Story = {}
export const RoughGuess: Story = { args: { at: { ...SPOT, estimated: true } } }
export const None: Story = { args: { at: null } }
export const Locating: Story = { args: { at: null, locating: true } }
export const Conflict: Story = {
  args: {
    conflict: {
      choice: {
        at: Date.now() - 120_000,
        author: 'Anna',
        name: 'pin',
        onPick: nothing,
        ready: true,
        side: 'mine',
        you: false,
      },
      version: '0',
    },
  },
}
