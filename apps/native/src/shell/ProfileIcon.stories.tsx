import type { Meta, StoryObj } from '@storybook/react-native'
import { ProfileIcon } from './ProfileIcon'

const meta = {
  args: { color: '#4a4458', symbol: { android: 'person', ios: 'person.crop.circle' } },
  component: ProfileIcon,
} satisfies Meta<typeof ProfileIcon>
export default meta

type Story = StoryObj<typeof meta>

export const Initials: Story = { args: { name: 'ada lovelace' } }
export const OneWord: Story = { args: { name: 'ada' } }
export const NameNotSynced: Story = {}
