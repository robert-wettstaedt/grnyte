import { Text } from '@expo/ui'
import type { Meta, StoryObj } from '@storybook/react-native'
import { nothing } from '../../../../auth/story.harness'
import { inForm } from '../../check/story.harness'
import { SheetField } from './SheetField'

const meta = {
  args: {
    label: 'Humidity',
    name: 'humidity',
    onChange: nothing,
    optional: true,
    picker: () => <Text>The control</Text>,
    spoken: '45 %',
    value: 45,
  },
  component: SheetField<number>,
  decorators: [inForm],
} satisfies Meta<typeof SheetField<number>>

export default meta
type Story = StoryObj<typeof meta>

export const Filled: Story = {}
export const Empty: Story = { args: { value: undefined } }
export const EmptyInAConflict: Story = { args: { conflicting: true, value: undefined } }
export const Required: Story = { args: { optional: false } }
/** Not read yet. */
export const Waiting: Story = { args: { spoken: '', value: undefined, waiting: true } }
