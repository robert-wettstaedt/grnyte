import type { Meta, StoryObj } from '@storybook/react-native'
import { useState } from 'react'
import { View } from 'react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { ActionButton } from '../../../../auth/ui/ActionButton'
import { withMedia } from '../../../../media/stories.fixture'
import { NOW } from '../../../stories.fixture'
import { dayItems } from '../days'
import { daysClimbed, rowOf } from '../days.fixture'
import { SessionList } from './SessionList'

const meta = {
  args: {
    bottom: 0,
    count: { value: '198 ascents' },
    items: [],
    onExplore: () => undefined,
    onRetry: () => undefined,
    rowOf,
    state: 'rows',
  },
  component: SessionList,
  decorators: [
    withMedia,
    (Story) => (
      <SafeAreaProvider>
        <Story />
      </SafeAreaProvider>
    ),
  ],
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof SessionList>
export default meta
type Story = StoryObj<typeof meta>

/** 66 days, built here: hundreds of rows as `args` stop Storybook. "Drop" takes the ascents after the first away one by one, and a day with its last. */
function Days(args: Story['args']) {
  const [dropped, setDropped] = useState(0)
  const days = daysClimbed(198)
    .map((day) => ({ ...day, ascents: day.ascents.filter(({ id }) => id === 198 || id < 198 - dropped) }))
    .filter(({ ascents }) => ascents.length > 0)
  const items = dayItems(days, NOW)
  return (
    <View style={{ flex: 1 }}>
      <View style={{ alignItems: 'center', paddingTop: 8 }}>
        <ActionButton inline label="Drop an ascent" onPress={() => setDropped(dropped + 1)} small testID="drop" />
      </View>
      <SessionList {...meta.args} {...args} items={items} />
    </View>
  )
}
export const Rows: Story = { render: (args) => <Days {...args} /> }
/** The logbook is still arriving: a bar in place of the number. */
export const Arriving: Story = { args: { count: { value: undefined } }, render: (args) => <Days {...args} /> }
/** Offline with a part of the logbook: no line. */
export const NoCount: Story = { args: { count: undefined }, render: (args) => <Days {...args} /> }
export const Loading: Story = { args: { count: { value: undefined }, state: 'loading' } }
export const NothingLogged: Story = { args: { count: undefined, state: 'empty' } }
export const NotDownloaded: Story = { args: { count: undefined, state: 'notDownloaded' } }
export const Failed: Story = { args: { count: undefined, state: 'failed' } }
