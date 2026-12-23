import type { Meta, StoryObj } from '@storybook/react-native'
import type { ComponentProps } from 'react'
import { useTheme } from '../theme/useTheme'
import { ProfileIcon } from './ProfileIcon'

/** In the theme's idle colour, as the bar draws it. */
function Themed(props: Omit<ComponentProps<typeof ProfileIcon>, 'color'>) {
  return <ProfileIcon {...props} color={useTheme().muted} />
}

const meta = {
  component: Themed,
} satisfies Meta<typeof Themed>
export default meta

type Story = StoryObj<typeof meta>

export const Initials: Story = { args: { name: 'ada lovelace' } }
export const OneWord: Story = { args: { name: 'ada' } }
export const NameNotSynced: Story = {}
