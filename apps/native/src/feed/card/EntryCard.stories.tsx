import type { Meta, StoryObj } from '@storybook/react-native'
import { useState } from 'react'
import { Button } from 'react-native'
import { ThemedText } from '../../theme/ThemedText'
import { useTheme } from '../../theme/useTheme'
import { GROUP } from '../../ui/group'
import { EntryCard } from './EntryCard'
import { withPage } from './withCard.fixture'

const WORDS = <ThemedText style={{ padding: GROUP.padding }}>Kante direkt</ThemedText>

const meta = {
  args: { children: WORDS },
  component: EntryCard,
  decorators: [withPage],
} satisfies Meta<typeof EntryCard>
export default meta
type Story = StoryObj<typeof meta>

export const Card: Story = {}
/** A ground of its own fades in and out. */
export const Ground: Story = {
  render: function Render(args) {
    const [tinted, setTinted] = useState(true)
    const { fill } = useTheme()
    return (
      <>
        <EntryCard ground={tinted ? fill : undefined}>{args.children}</EntryCard>
        <Button onPress={() => setTinted((before) => !before)} title={tinted ? 'Plain' : 'Tinted'} />
      </>
    )
  },
}
/** The ground fades while the card grows. */
export const Quiet: Story = {
  render: function Render(args) {
    const [quiet, setQuiet] = useState(true)
    return (
      <>
        <EntryCard quiet={quiet}>
          {args.children}
          {!quiet && args.children}
        </EntryCard>
        <EntryCard>{args.children}</EntryCard>
        <Button onPress={() => setQuiet((before) => !before)} title={quiet ? 'Open' : 'Close'} />
      </>
    )
  },
}
