import type { Meta, StoryObj } from '@storybook/react-native'
import { profileTerms, termsAgree } from '../message'
import { nothing } from '../story.harness'
import { TermsLine } from './TermsLine'

const meta = {
  args: { onOpen: nothing, text: '' },
  component: TermsLine,
} satisfies Meta<typeof TermsLine>

export default meta
type Story = StoryObj<typeof meta>

export const SignIn: Story = { render: (args) => <TermsLine {...args} text={termsAgree()} /> }
export const Profile: Story = {
  render: (args) => <TermsLine {...args} text={profileTerms()} />,
}
