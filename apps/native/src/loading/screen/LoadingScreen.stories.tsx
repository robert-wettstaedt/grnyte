import type { Meta, StoryObj } from '@storybook/react-native'
import { LoadingScreen } from './LoadingScreen'
import { SwapScreen } from './SwapScreen'

const meta = { component: LoadingScreen } satisfies Meta<typeof LoadingScreen>
export default meta

export const Swap: StoryObj<typeof meta> = { args: { children: null }, render: () => <SwapScreen /> }
