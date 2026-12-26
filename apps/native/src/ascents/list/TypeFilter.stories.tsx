import type { Meta, StoryObj } from '@storybook/react-native'
import { TypeFilter } from './TypeFilter'

// On iOS the filter is a button in the bar, which a story does not have: the app shows it.
const meta = {
  args: {
    choices: [
      { count: 12, key: 'all' },
      { count: 3, key: 'flash' },
      { count: 5, key: 'redpoint' },
      { count: 4, key: 'attempt' },
      { count: 0, key: 'repeat' },
    ],
    onChange: () => undefined,
    value: 'all',
  },
  component: TypeFilter,
} satisfies Meta<typeof TypeFilter>
export default meta
type Story = StoryObj<typeof meta>

export const All: Story = {}
export const Flash: Story = { args: { value: 'flash' } }
