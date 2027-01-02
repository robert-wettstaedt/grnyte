import type { Meta, StoryObj } from '@storybook/react-native'
import { nothing } from '../story.harness'
import { ActionButton } from './ActionButton'

const meta = {
  args: { label: 'Create account', onPress: nothing, testID: 'action' },
  component: ActionButton,
} satisfies Meta<typeof ActionButton>

export default meta
type Story = StoryObj<typeof meta>

export const Primary: Story = {}
export const Busy: Story = { args: { busy: true } }
export const Outlined: Story = { args: { outlined: true } }
/** Beside a filled one on a grey ground. */
export const Neutral: Story = { args: { neutral: true, outlined: true } }
/** In a list's row. */
export const Small: Story = { args: { inline: true, small: true } }
/** As wide as its label, for a row of buttons. */
export const Inline: Story = { args: { inline: true } }
/** Over a page: at the largest text sizes it grows no further. */
export const Capped: Story = { args: { capped: true } }
