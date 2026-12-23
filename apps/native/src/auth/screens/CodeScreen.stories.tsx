import type { Meta, StoryObj } from '@storybook/react-native'
import { m } from '../../paraglide/messages'
import { hangs, nothing, refuses } from '../story.harness'
import { CodeScreen } from './CodeScreen'

const meta = {
  args: {
    onBack: nothing,
    onResend: refuses('auth_unexpectedError'),
    onSubmit: refuses('auth_codeWrong', 'code'),
    subtitle: () => m.auth_codeSentTo({ email: 'ada@example.com' }),
    title: m.auth_codeTitle,
  },
  component: CodeScreen,
} satisfies Meta<typeof CodeScreen>

export default meta
type Story = StoryObj<typeof meta>

export const JustSent: Story = {}
export const ResendReady: Story = { args: { sentAt: 0 } }
export const ResendRefused: Story = { args: { onResend: refuses('auth_rateLimited'), sentAt: 0 } }
export const Checking: Story = { args: { onSubmit: hangs } }
