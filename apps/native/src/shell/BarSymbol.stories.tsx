import type { Meta, StoryObj } from '@storybook/react-native'
import { BarSymbol } from './BarSymbol'

const meta = {
  args: { color: '#4a4458', symbol: { android: 'explore', ios: 'map' } },
  component: BarSymbol,
} satisfies Meta<typeof BarSymbol>
export default meta

export const Explore: StoryObj<typeof meta> = {}
