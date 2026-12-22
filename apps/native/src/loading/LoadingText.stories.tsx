import type { Meta, StoryObj } from '@storybook/react-native'
import { View } from 'react-native'
import { LoadingText } from './LoadingText'

const meta = {
  args: { style: { fontSize: 22, fontWeight: '700', lineHeight: 28 }, value: null },
  component: LoadingText,
  decorators: [
    (Story) => (
      <View style={{ padding: 16 }}>
        <Story />
      </View>
    ),
  ],
} satisfies Meta<typeof LoadingText>
export default meta

type Story = StoryObj<typeof meta>

export const Missing: Story = {}
export const Known: Story = { args: { value: 'Bahratal' } }
export const KnownLong: Story = { args: { value: 'Elbsandsteingebirge, Gebiet der Steine, Sektor Nord' } }
export const MissingDetail: Story = { args: { style: { fontSize: 13, lineHeight: 18 }, width: '33%' } }
