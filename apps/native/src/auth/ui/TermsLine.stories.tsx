import en from '@grnyte/shared/messages/en'
import type { Meta, StoryObj } from '@storybook/react-native'
import { TERMS_AGREE } from '../message'
import { nothing } from '../story.harness'
import { TermsLine } from './TermsLine'

const meta = {
  args: { onOpen: nothing, text: TERMS_AGREE },
  component: TermsLine,
} satisfies Meta<typeof TermsLine>

export default meta
type Story = StoryObj<typeof meta>

export const SignIn: Story = {}
export const Profile: Story = { args: { text: en.auth_profileTerms } }
