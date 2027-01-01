import type { Meta, StoryObj } from '@storybook/react-native'
import { inForm, pressed } from '../check/story.harness'
import { PageField } from './PageField'

const LINES =
  'Sit start on the left arete.\n\nThe crux is the long move to the sloper: keep the right heel until the hand has settled.'

const meta = {
  args: { label: 'Notes', name: 'notes', onOpen: () => undefined, optional: true, value: '' },
  component: PageField,
  decorators: [inForm],
} satisfies Meta<typeof PageField>

export default meta
type Story = StoryObj<typeof meta>

export const Empty: Story = {}
export const OneLine: Story = { args: { value: 'Top was still wet.' } }
export const Long: Story = { args: { value: Array(6).fill(LINES).join('\n\n') } }
export const Hint: Story = { args: { hint: 'Beta, conditions, who you climbed with', value: LINES } }
/** The chosen one of two versions is empty. */
export const EmptyVersion: Story = { args: { conflicting: true, other: LINES } }
export const Missing: Story = { args: { optional: false }, decorators: [pressed] }
/** Not read yet. */
export const Waiting: Story = {
  args: { hint: 'Beta, conditions, who you climbed with', value: undefined, waiting: true },
}
