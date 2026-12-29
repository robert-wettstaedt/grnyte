import type { Meta, StoryObj } from '@storybook/react-native'
import { ProfileSection } from './ProfileSection'

const meta = { args: { title: 'Recent sessions' }, component: ProfileSection } satisfies Meta<typeof ProfileSection>
export default meta
type Story = StoryObj<typeof meta>

export const Section: Story = {}
