import en from '@grnyte/shared/messages/en'
import type { Meta, StoryObj } from '@storybook/react-native'
import { nothing } from '../story.harness'
import { WelcomeScreen } from './WelcomeScreen'

const meta = {
  args: { onCreateAccount: nothing, onOpenLegal: nothing, onSignIn: nothing },
  component: WelcomeScreen,
} satisfies Meta<typeof WelcomeScreen>

export default meta

export const Welcome: StoryObj<typeof meta> = {}

export const SessionEnded: StoryObj<typeof meta> = { args: { notice: en.auth_sessionEnded } }
