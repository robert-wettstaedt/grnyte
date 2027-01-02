import type { Meta, StoryObj } from '@storybook/react-native'
import { useState } from 'react'
import { View } from 'react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { ActionButton } from '../../../auth/ui/ActionButton'
import { withMedia } from '../../../media/stories.fixture'
import { ProfileHeader } from '../../../profile/header/ProfileHeader'
import { ProfileSection } from '../../../profile/ProfileSection'
import { NOW } from '../../stories.fixture'
import { daysClimbed, rowOf } from './days.fixture'
import { LogbookList } from './LogbookList'

const nothing = () => undefined
const DAYS_CLIMBED = daysClimbed(45)

const header = (figure?: (known: string) => string) => (
  <ProfileHeader contributions={figure?.('43')} hardest={figure?.('7A')} name="Mara" sends={figure?.('38')} />
)
const none = { days: [], header: header(() => '—') }

const meta = {
  args: {
    days: DAYS_CLIMBED,
    header: header((known) => known),
    now: NOW,
    onAll: nothing,
    onExplore: nothing,
    onRetry: nothing,
    rowOf,
    state: 'rows',
    whole: true,
  },
  component: LogbookList,
  decorators: [
    withMedia,
    (Story) => (
      <SafeAreaProvider>
        <Story />
      </SafeAreaProvider>
    ),
  ],
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof LogbookList>
export default meta
type Story = StoryObj<typeof meta>

export const Days: Story = {}
/** The logbook is not whole yet: no number. */
export const Arriving: Story = { args: { whole: false } }
/** Six days and no more: nothing leads on. */
export const SixDays: Story = { args: { days: DAYS_CLIMBED.slice(0, 6) } }

const block = (title: string, height: number) => ({
  element: (
    <>
      <ProfileSection title={title} />
      <View style={{ backgroundColor: '#8884', borderRadius: 12, height, margin: 16 }} />
    </>
  ),
  key: title,
})

/** Below "Show all". The second one can go and come back. */
function WithSections(args: Story['args']) {
  const [both, setBoth] = useState(true)
  const toggle = {
    element: (
      <View style={{ alignItems: 'center', paddingTop: 16 }}>
        <ActionButton inline label="Toggle the first section" onPress={() => setBoth(!both)} small testID="toggle" />
      </View>
    ),
    key: 'toggle',
  }
  return (
    <LogbookList
      {...meta.args}
      {...args}
      sections={[...(both ? [block('Open projects', 180)] : []), block('Completed projects', 120), toggle]}
    />
  )
}
export const Sections: Story = { render: (args) => <WithSections {...args} /> }
export const Loading: Story = { args: { days: [], header: header(), state: 'loading' } }
export const NothingLogged: Story = { args: { ...none, state: 'empty' } }
export const NotDownloaded: Story = { args: { ...none, state: 'notDownloaded' } }
export const Failed: Story = { args: { ...none, state: 'failed' } }
