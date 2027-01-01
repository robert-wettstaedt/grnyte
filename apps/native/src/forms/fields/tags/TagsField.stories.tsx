import type { Meta, StoryObj } from '@storybook/react-native'
import { inForm } from '../check/story.harness'
import { TagsField } from './TagsField'

const meta = {
  args: { onOpen: () => undefined, value: [] },
  component: TagsField,
  decorators: [inForm],
} satisfies Meta<typeof TagsField>

export default meta
type Story = StoryObj<typeof meta>

export const None: Story = {}
export const Some: Story = { args: { value: ['high', 'SD'] } }
/** More than the row's three lines hold. */
export const Many: Story = { args: { value: Array.from({ length: 30 }, (_, i) => `tag ${i + 10}`) } }
/** Not read yet. */
export const Waiting: Story = { args: { value: undefined, waiting: true } }
