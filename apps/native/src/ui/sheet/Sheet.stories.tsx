import type { Meta, StoryObj } from '@storybook/react-native'
import { useState } from 'react'
import { Button, ScrollView, View } from 'react-native'
import { UserRow } from '../../profile/UserRow'
import { Sheet } from './Sheet'

const NAMES = ['ada lovelace', 'Mara', 'Jonas']

const meta = {
  args: {
    children: NAMES.map((name) => <UserRow key={name} name={name} />),
    onClose: () => undefined,
    open: false,
    title: 'Title',
  },
  component: Sheet,
  render: function Opens(args) {
    const [open, setOpen] = useState(false)
    return (
      <View style={{ padding: 24 }}>
        <Button onPress={() => setOpen(true)} title="Open" />
        <Sheet {...args} onClose={() => setOpen(false)} open={open} />
      </View>
    )
  },
} satisfies Meta<typeof Sheet>
export default meta
type Story = StoryObj<typeof meta>

export const AsHighAsItsContent: Story = {}
export const Tall: Story = {
  args: {
    children: (
      <ScrollView contentContainerStyle={{ paddingBottom: 48 }} nestedScrollEnabled>
        {Array.from({ length: 30 }, (_, index) => (
          <UserRow key={index} name={`Climber ${index + 1}`} />
        ))}
      </ScrollView>
    ),
    tall: true,
  },
}
/** Closes after two seconds and opens again while it still moves. It must stay open then. */
export const ReopenedWhileClosing: Story = {
  render: function Reopens(args) {
    const [open, setOpen] = useState(false)
    const run = () => {
      setOpen(true)
      setTimeout(() => setOpen(false), 2000)
      setTimeout(() => setOpen(true), 2100)
    }
    return (
      <View style={{ padding: 24 }}>
        <Button onPress={run} title="Open" />
        <Sheet {...args} onClose={() => setOpen(false)} open={open} />
      </View>
    )
  },
}
