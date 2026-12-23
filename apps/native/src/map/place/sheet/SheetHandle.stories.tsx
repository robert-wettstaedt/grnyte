import type { Meta, StoryObj } from '@storybook/react-native'
import { SheetHandle } from './SheetHandle'

const meta = { args: { lowered: false, onPress: () => undefined }, component: SheetHandle } satisfies Meta<
  typeof SheetHandle
>
export default meta

export const Default: StoryObj<typeof meta> = {}
