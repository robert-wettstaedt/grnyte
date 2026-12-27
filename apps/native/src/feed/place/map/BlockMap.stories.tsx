import type { Meta, StoryObj } from '@storybook/react-native'
import { withMedia } from '../../../media/stories.fixture'
import { BlockMap } from './BlockMap'

const meta = {
  args: { at: { estimated: false, lat: 47.9959, long: 7.8522 } },
  component: BlockMap,
  decorators: [withMedia],
} satisfies Meta<typeof BlockMap>
export default meta
type Story = StoryObj<typeof meta>

/** A city's square. */
export const Exact: Story = {}
/** Someone put the pin near the block. */
export const Estimated: Story = { args: { at: { estimated: true, lat: 47.9959, long: 7.8522 } } }
