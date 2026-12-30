import type { Meta, StoryObj } from '@storybook/react-native'
import { withCard, withPage } from '../../card/withCard.fixture'
import { EntryBars } from './EntryBars'

const BAR = { chips: [], commentCount: 0, eventId: 1, readonly: false, regionFk: 1 }
const FIRE = { count: 2, emoji: '🔥', mine: false, names: ['Mara', 'Jonas'] }

const meta = {
  args: { bars: [{ adds: true, bar: BAR }], onReact: () => undefined },
  component: EntryBars,
  decorators: [withCard, withPage],
} satisfies Meta<typeof EntryBars>
export default meta
type Story = StoryObj<typeof meta>

export const Button: Story = {}
/** Below rows, a line parts it from them. */
export const Lined: Story = { args: { lined: true } }
/** Of several, only the first that shows has the line. */
export const LinedOnce: Story = {
  args: {
    bars: [
      { adds: true, bar: { ...BAR, readonly: true } },
      { adds: true, bar: { ...BAR, chips: [FIRE], eventId: 2 } },
      { adds: true, bar: { ...BAR, chips: [FIRE], eventId: 3 } },
    ],
    lined: true,
  },
}
export const Reacted: Story = { args: { bars: [{ adds: true, bar: { ...BAR, chips: [FIRE] } }] } }
