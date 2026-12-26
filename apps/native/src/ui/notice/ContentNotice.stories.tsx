import type { Meta, StoryObj } from '@storybook/react-native'
import { useState } from 'react'
import { Button, ScrollView } from 'react-native'
import { useTheme } from '../../theme/useTheme'
import { ContentNotice } from './ContentNotice'

const nothing = () => undefined

const meta = {
  args: {
    description: 'When somebody logs this route, it shows up here.',
    icon: 'mountain',
    title: 'No ascents yet',
  },
  component: ContentNotice,
  decorators: [
    (Story) => (
      <ScrollView
        contentContainerStyle={{ flexGrow: 1 }}
        contentInsetAdjustmentBehavior="automatic"
        style={{ backgroundColor: useTheme().background }}
      >
        <Story />
      </ScrollView>
    ),
  ],
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof ContentNotice>
export default meta
type Story = StoryObj<typeof meta>

export const Empty: Story = {}
export const Filtered: Story = {
  args: {
    action: { label: 'Show all ascents', onPress: nothing },
    description: 'Nobody has flashed this route so far.',
    icon: 'bolt',
    title: 'No flashes yet',
  },
}
export const NotFound: Story = {
  args: {
    description: 'It may have been deleted, or you no longer have access to its region.',
    icon: 'map-pin-x',
    title: 'Route not found',
  },
}
export const Offline: Story = {
  args: {
    description: 'This isn’t on your device yet. Connect once and it downloads for next time.',
    icon: 'no-signal',
    title: 'Not downloaded',
  },
}
export const Failed: Story = {
  args: {
    action: { label: 'Retry', onPress: nothing },
    description: 'Something unexpected happened. Try again.',
    icon: 'alert-triangle',
    title: 'Something went wrong',
  },
}
export const Search: Story = {
  args: { description: 'Check the spelling or try another name.', icon: 'search', title: 'No results for “egg”' },
}
export const WithoutTitle: Story = { args: { ...NotFound.args, title: undefined } }
export const LongTexts: Story = {
  args: {
    action: { label: 'Alle Begehungen anzeigen', onPress: nothing },
    description:
      'Möglicherweise wurde sie gelöscht, oder du hast keinen Zugriff mehr auf die Region, in der sie liegt. Frag am besten die Person, die dir den Link geschickt hat.',
    icon: 'map-pin-x',
    title: 'Keine Ergebnisse für „Donaudampfschifffahrtsgesellschaft“',
  },
}
export const Appearing: Story = {
  args: { announce: true },
  render: function Appearing(args) {
    const [shown, setShown] = useState(false)
    return (
      <>
        <Button onPress={() => setShown((last) => !last)} title="Toggle" />
        {shown && <ContentNotice {...args} />}
      </>
    )
  },
}
