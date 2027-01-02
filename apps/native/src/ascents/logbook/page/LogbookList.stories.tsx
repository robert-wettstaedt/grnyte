import { groupByDay } from '@grnyte/shared/entities/logbook/ascent/days'
import { DAY_MS } from '@grnyte/shared/i18n/relativeTime'
import type { Meta, StoryObj } from '@storybook/react-native'
import { useState } from 'react'
import { View } from 'react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { ActionButton } from '../../../auth/ui/ActionButton'
import { withMedia } from '../../../media/stories.fixture'
import { ProfileHeader } from '../../../profile/header/ProfileHeader'
import { ProfileSection } from '../../../profile/ProfileSection'
import { gradesOf } from '../../../route/gradesOf.fixture'
import { anAscent, NOW, photos, renderNote } from '../../stories.fixture'
import type { LogbookAscent } from '../ascent'
import { LogbookList } from './LogbookList'

const nothing = () => undefined
const TODAY = NOW - (NOW % DAY_MS)
const NAMES = ['Morning Traverse', 'Left Heel', 'Riss', 'Schattenkante', 'Slab for Breakfast', 'Dach']
const PLACES = [
  ['North Forest', 'Block 4'],
  ['Chironico', 'Nordblock'],
  ['North Forest', 'Block 11'],
]

/** Three ascents on every third day, some with a note or photos. */
const DAYS_CLIMBED = groupByDay(
  Array.from({ length: 45 }, (_, i): LogbookAscent => ({
    ...anAscent({
      dateTime: TODAY - Math.floor(i / 3) * 3 * DAY_MS,
      files: i % 7 === 1 ? photos(6) : [],
      gradeFk: [16, undefined, undefined, undefined][i % 4],
      id: 45 - i,
      notes: i % 5 === 0 ? 'Left heel is the key, and the crimp only holds when it is cold. The top is easy.' : '',
      type: (['flash', 'redpoint', 'attempt', 'repeat'] as const)[i % 4],
      uuid: `ascent-${45 - i}`,
    }),
    route: {
      gradeFk: [19, 16][i % 2],
      id: i,
      name: NAMES[i % NAMES.length],
      places: PLACES[i % PLACES.length],
      rating: i % 4,
    },
  })),
)

const header = (figure?: (known: string) => string) => (
  <ProfileHeader contributions={figure?.('43')} hardest={figure?.('7A')} name="Mara" sends={figure?.('38')} />
)
const none = { days: [], header: header(() => '—') }

const meta = {
  args: {
    days: DAYS_CLIMBED,
    header: header((known) => known),
    now: NOW,
    onExplore: nothing,
    onRetry: nothing,
    rowOf: (ascent) => ({
      actions: ['edit', 'delete'],
      ascent,
      gradeOf: gradesOf({ 16: '6C+', 19: '7A' }),
      imperial: false,
      onAction: nothing,
      onMedia: nothing,
      onRoute: nothing,
      renderNote,
    }),
    state: 'rows',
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

const block = (title: string, height: number) => ({
  element: (
    <>
      <ProfileSection title={title} />
      <View style={{ backgroundColor: '#8884', borderRadius: 12, height, margin: 16 }} />
    </>
  ),
  key: title,
})

/** Below "Show more". A press slides both down, and only the button is new. The second one can go and come back. */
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
/** What the profile lists apart from the logbook follows the invitation, which then takes only its own room. */
export const NothingLoggedWithSection: Story = {
  args: { ...none, sections: [block('First ascents', 180)], state: 'empty' },
}
export const NotDownloaded: Story = { args: { ...none, state: 'notDownloaded' } }
export const Failed: Story = { args: { ...none, state: 'failed' } }
