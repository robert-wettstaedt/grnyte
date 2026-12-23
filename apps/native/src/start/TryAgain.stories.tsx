import type { Meta, StoryObj } from '@storybook/react-native'
import { TryAgain } from './TryAgain'

const meta = { args: { onRetry: () => {} }, component: TryAgain } satisfies Meta<typeof TryAgain>
export default meta

export const StoreUnreadable: StoryObj<typeof meta> = {}
