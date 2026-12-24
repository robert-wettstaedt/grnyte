import type { Meta, StoryObj } from '@storybook/react-native'
import { nothing } from '../../auth/story.harness'
import { CloseButton } from './CloseButton'

const meta = {
  args: { label: 'Close', onPress: nothing },
  component: CloseButton,
} satisfies Meta<typeof CloseButton>
export default meta

export const Default: StoryObj<typeof meta> = {}
