import type { Meta, StoryObj } from '@storybook/react-native'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { COUNTS, GRADES } from '../../map/explore/filter/fixture'
import { GroupPage } from '../../ui/group.fixture'
import { ChartSection } from './ChartSection'
import { columnsOf } from './columns'

const meta = {
  args: {
    all: 148,
    columns: columnsOf(GRADES, 'FB', COUNTS),
    title: 'Grades',
    words: (count) => `${count} routes`,
  },
  component: ChartSection,
  decorators: [
    (Story) => (
      <GestureHandlerRootView>
        <GroupPage>
          <Story />
        </GroupPage>
      </GestureHandlerRootView>
    ),
  ],
} satisfies Meta<typeof ChartSection>
export default meta

type Story = StoryObj<typeof meta>

export const Bars: Story = {}
export const Note: Story = { args: { note: { title: 'No routes yet.' } } }
export const Loading: Story = { args: { loading: true } }
/** Counted, but nothing to draw: the heading alone. */
export const NoBars: Story = { args: { all: 0, columns: [] } }
