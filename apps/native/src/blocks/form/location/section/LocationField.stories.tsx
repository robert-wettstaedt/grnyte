import type { Meta, StoryObj } from '@storybook/react-native'
import { useEffect, useState } from 'react'
import type { Side } from '../../../../forms/conflict/choices'
import type { Spot } from '../../../../forms/edit/edited'
import { CheckContext } from '../../../../forms/fields/check/CheckContext'
import { FormBody } from '../../../../forms/FormBody'
import { withMedia } from '../../../../media/stories.fixture'
import { LocationField } from './LocationField'

const SPOT: Spot = { estimated: false, lat: 47.9959, long: 7.8522 }
const nothing = () => undefined

const meta = {
  args: { at: SPOT, imperial: false, locating: false, onChange: nothing, onLocate: nothing, onPick: nothing },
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
export const Refused: Story = {
  decorators: [
    (Story) => (
      <CheckContext value={{ asked: 0, claim: () => false, refusal: { code: 'refused', field: 'pin' } }}>
        <Story />
      </CheckContext>
    ),
  ],
}
const OTHER: Spot = { estimated: false, lat: 47.99615, long: 7.85355 }
const AT = Date.now() - 120_000
const conflictOf = (side: Side, other: null | Spot | undefined, onPick: (side: Side) => void = nothing) => ({
  choice: {
    at: AT,
    author: 'Anna',
    name: 'pin',
    onPick,
    ready: other !== undefined,
    side,
    you: false,
  },
  other,
  version: '0',
})
export const Conflict: Story = {
  render: function Render(args) {
    const [side, setSide] = useState<Side>('mine')
    const [at, other] = side === 'mine' ? [SPOT, OTHER] : [OTHER, SPOT]
    return (
      <FormBody busy={false}>
        <LocationField {...args} at={at} conflict={conflictOf(side, other, setSide)} moves />
      </FormBody>
    )
  },
}
/** The other person removed it. */
export const ConflictRemoved: Story = { args: { conflict: conflictOf('mine', null) } }
/** The other version arrives after three seconds. */
export const ConflictLate: Story = {
  render: function Render(args) {
    const [side, setSide] = useState<Side>('mine')
    const [late, setLate] = useState<Spot>()
    useEffect(() => {
      const timer = setTimeout(() => setLate(OTHER), 3000)
      return () => clearTimeout(timer)
    }, [])
    const [at, other] = side === 'mine' ? [SPOT, late] : [OTHER, SPOT]
    return (
      <FormBody busy={false}>
        <LocationField {...args} at={at} conflict={conflictOf(side, other, setSide)} moves />
      </FormBody>
    )
  },
}
