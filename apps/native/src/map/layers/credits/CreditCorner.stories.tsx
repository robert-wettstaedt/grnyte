import type { Meta, StoryObj } from '@storybook/react-native'
import { CreditCorner } from './CreditCorner'

const meta = { args: { onPress: () => undefined }, component: CreditCorner } satisfies Meta<typeof CreditCorner>
export default meta

export const Default: StoryObj<typeof meta> = {}
