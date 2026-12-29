import { ICONS, type FilledIconName, type IconName } from '@grnyte/shared/theme/icons'
import type { Meta, StoryObj } from '@storybook/react-native'
import { useState } from 'react'
import { Button, ScrollView, View } from 'react-native'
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

/** Every size in use, solid and see-through: none is cut off. */
export const Sizes: Story = {
  render: ({ color }) => (
    <View style={{ gap: 16, padding: 24, paddingTop: 64 }}>
      {[color, `${color.slice(0, 7)}66`].map((each) => (
        <View key={each} style={{ alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
          {[12, 14, 15, 16, 18, 20, 22, 24, 48].map((size) => (
            <Icon color={each} key={size} name="users" size={size} />
          ))}
        </View>
      ))}
    </View>
  ),
}

/** Each press shows other symbols in the same place: none may be missing for a moment. */
export const Changes: Story = {
  render: function Changing({ color }) {
    const [on, setOn] = useState(false)
    return (
      <View style={{ alignItems: 'center', gap: 24, padding: 24, paddingTop: 64 }}>
        <Icon color={color} name={on ? 'check' : 'copy'} size={48} />
        <Icon color={color} filled={on} name="bookmark" size={48} />
        <Button onPress={() => setOn(!on)} title="Change" />
      </View>
    )
  },
}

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
