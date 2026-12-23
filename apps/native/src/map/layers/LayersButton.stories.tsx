import type { Meta, StoryObj } from '@storybook/react-native'
import { LayersButton } from './LayersButton'

const meta = { args: { onPress: () => undefined }, component: LayersButton } satisfies Meta<typeof LayersButton>
export default meta

export const Default: StoryObj<typeof meta> = {}
