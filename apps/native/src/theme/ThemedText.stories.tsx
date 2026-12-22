import type { Meta, StoryObj } from '@storybook/react-native'
import { ThemedText } from './ThemedText'

const meta = {
  args: { children: 'Fontainebleau' },
  component: ThemedText,
} satisfies Meta<typeof ThemedText>
export default meta

type Story = StoryObj<typeof meta>

export const Body: Story = {}
export const Styled: Story = { args: { style: { fontSize: 20, fontWeight: '600' } } }
