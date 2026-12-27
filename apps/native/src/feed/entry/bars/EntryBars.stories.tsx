import type { Meta, StoryObj } from '@storybook/react-native'
import { EntryBars } from './EntryBars'

const BAR = { chips: [], commentCount: 0, eventId: 1, readonly: false, regionFk: 1 }
const FIRE = { count: 2, emoji: '🔥', mine: false, names: ['Mara', 'Jonas'] }

const meta = {
  args: { bars: [{ adds: true, bar: BAR }], onReact: () => undefined },
  component: EntryBars,
} satisfies Meta<typeof EntryBars>
export default meta
type Story = StoryObj<typeof meta>

export const Button: Story = {}
export const Reacted: Story = { args: { bars: [{ adds: true, bar: { ...BAR, chips: [FIRE] } }] } }
