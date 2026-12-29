import type { Meta, StoryObj } from '@storybook/react-native'
import { nothing } from '../../auth/story.harness'
import { FormBody } from '../FormBody'
import { FormButton } from './FormButton'

const meta = {
  args: { label: 'Create account', onPress: nothing, testID: 'action' },
  component: FormButton,
  decorators: [
    (Story) => (
      <FormBody busy={false} title="Sample form">
        <Story />
      </FormBody>
    ),
  ],
} satisfies Meta<typeof FormButton>

export default meta
type Story = StoryObj<typeof meta>

export const Filled: Story = {}
export const Busy: Story = { args: { busy: true } }
export const Destructive: Story = { args: { destructive: true, label: 'Delete' } }
export const Disabled: Story = { args: { disabled: true } }
/** On Android the checkmark of a form's bar. iOS shows the word. */
export const Icon: Story = { args: { icon: 'check', inline: true, label: 'Save' } }
export const IconBusy: Story = { args: { busy: true, icon: 'check', inline: true, label: 'Save' } }
export const Inline: Story = { args: { inline: true, label: 'Save' } }
/** As wide as `Inline`, so that a bar does not move. */
export const InlineBusy: Story = { args: { busy: true, inline: true, label: 'Save' } }
export const Outlined: Story = { args: { outlined: true } }
export const Quiet: Story = { args: { quiet: true } }
export const QuietBusy: Story = { args: { busy: true, quiet: true } }
export const WithLead: Story = { args: { lead: 'Already have an account?', quiet: true } }
