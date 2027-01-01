import type { Meta, StoryObj } from '@storybook/react-native'
import { inForm } from '../check/story.harness'
import { FirstAscensionistsField } from './FirstAscensionistsField'

const meta = {
  args: { onOpen: () => undefined, value: [] },
  component: FirstAscensionistsField,
  decorators: [inForm],
} satisfies Meta<typeof FirstAscensionistsField>

export default meta
type Story = StoryObj<typeof meta>

export const None: Story = {}
export const One: Story = { args: { value: [{ name: 'Lena Vogel' }] } }
export const Several: Story = {
  args: {
    value: ['Lena Vogel', 'Jonas Brandt', 'Amelie Koch', 'Ben Hartmann', 'Clara Weiss'].map((name) => ({ name })),
  },
}
/** Not read yet. */
export const Waiting: Story = { args: { value: undefined, waiting: true } }
