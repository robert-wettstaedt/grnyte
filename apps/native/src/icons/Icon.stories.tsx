import { ICONS, type FilledIconName, type IconName } from '@grnyte/shared/theme/icons'
import type { Meta, StoryObj } from '@storybook/react-native'
import { ScrollView } from 'react-native'
import { Icon } from './Icon'

const meta = {
  args: { color: '#8a7fa3', name: 'bookmark', size: 48 },
  component: Icon,
} satisfies Meta<typeof Icon>
export default meta

type Story = StoryObj<typeof meta>

/** An SF Symbol on iOS, a Material Symbol on Android. */
export const Symbol: Story = {}

/** No symbol on either platform: Lucide. */
export const Fallback: Story = { args: { name: 'pickaxe' } }

export const Filled: Story = { args: { filled: true, name: 'bookmark' } }

const NAMES = Object.keys(ICONS) as IconName[]
const FILLED = NAMES.filter((name): name is FilledIconName => 'filled' in ICONS[name])

/** The whole list in its order, then the active states, to compare the platforms. */
export const All: Story = {
  render: ({ color }) => (
    <ScrollView
      contentContainerStyle={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16, padding: 24, paddingTop: 64 }}
    >
      {NAMES.map((name) => (
        <Icon color={color} key={name} name={name} size={32} />
      ))}
      {FILLED.map((name) => (
        <Icon color={color} filled key={name} name={name} size={32} />
      ))}
    </ScrollView>
  ),
}
