import type { Meta, StoryObj } from '@storybook/react-native'
import { PlaceRow } from './PlaceRow'

const meta = { args: { name: 'North sector' }, component: PlaceRow } satisfies Meta<typeof PlaceRow>
export default meta

type Story = StoryObj<typeof meta>

export const Plain: Story = {}
export const Opens: Story = { args: { onPress: () => undefined } }
