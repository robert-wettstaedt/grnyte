import type { Meta, StoryObj } from '@storybook/react-native'
import { withMedia } from '../../../media/stories.fixture'
import { ChangedMap } from './ChangedMap'

const FROM = { kind: 'block', lat: 47.9959, long: 7.8522, variant: 'from' } as const
const PIN = { kind: 'block', lat: 47.99615, long: 7.85255, variant: 'pin' } as const

const meta = {
  args: { points: [FROM, PIN] },
  component: ChangedMap,
  decorators: [withMedia],
} satisfies Meta<typeof ChangedMap>
export default meta
type Story = StoryObj<typeof meta>

export const Moved: Story = {}
/** Four metres: the marks overlap. */
export const MovedALittle: Story = { args: { points: [FROM, { ...PIN, lat: 47.995936, long: 7.8522 }] } }
export const MovedFar: Story = { args: { points: [FROM, { ...PIN, lat: 47.9, long: 8.1 }] } }
export const Set: Story = { args: { points: [PIN] } }
export const RoughGuess: Story = { args: { points: [FROM, { ...PIN, estimated: true }] } }
/** Both on one spot: only the marker shows. */
export const Confirmed: Story = { args: { points: [{ ...PIN, estimated: true, variant: 'from' }, PIN] } }
export const Removed: Story = { args: { points: [{ ...FROM, variant: 'gone' }] } }
export const Parking: Story = { args: { points: [{ ...PIN, kind: 'parking' }] } }
export const ParkingRemoved: Story = { args: { points: [{ ...FROM, kind: 'parking', variant: 'gone' }] } }
