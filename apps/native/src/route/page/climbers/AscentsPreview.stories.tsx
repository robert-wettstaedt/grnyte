import type { Meta, StoryObj } from '@storybook/react-native'
import { useState } from 'react'
import { ScrollView } from 'react-native'
import { AscentRow } from '../../../ascents/row/AscentRow'
import { noticeOf } from '../../../ascents/screen/notice'
import { anAscent, NOW, photos, renderNote } from '../../../ascents/stories.fixture'
import { withMedia } from '../../../media/stories.fixture'
import { GroupPage } from '../../../ui/group.fixture'
import { AscentsPreview } from './AscentsPreview'

const nothing = () => undefined
const MINE = [anAscent({ climber: 'mira', files: photos(2), id: 9, type: 'redpoint', uuid: 'mine' })]
const OTHERS = [
  anAscent({ notes: '', uuid: 'b1' }),
  anAscent({ climber: 'jonas', id: 2, notes: 'Better in the shade.', type: 'redpoint', uuid: 'b2' }),
  anAscent({ climber: 'lena', gradeFk: undefined, id: 3, notes: '', rating: undefined, type: 'attempt', uuid: 'b3' }),
]
const why = (state: 'empty' | 'failed' | 'notDownloaded') =>
  noticeOf({ filter: 'all', onRetry: nothing, onShowAll: nothing, others: false, state, what: 'route' })

const meta = {
  args: { community: OTHERS, count: 12, mine: MINE, onSeeAll: nothing, renderRow: nothing },
  component: AscentsPreview,
  decorators: [withMedia],
  render: function Preview(args) {
    const [open, setOpen] = useState<string>()
    return (
      <GroupPage>
        <ScrollView>
          <AscentsPreview
            {...args}
            renderRow={(ascent, place) => (
              <AscentRow
                {...place}
                actions={ascent.uuid === 'mine' ? ['edit', 'delete'] : ['report']}
                ascent={ascent}
                expanded={ascent.uuid === open}
                gradeOf={() => '7A'}
                imperial={false}
                now={NOW}
                onAction={nothing}
                onClimber={nothing}
                onMedia={nothing}
                onToggle={() => setOpen(ascent.uuid === open ? undefined : ascent.uuid)}
                renderNote={renderNote}
              />
            )}
          />
        </ScrollView>
      </GroupPage>
    )
  },
} satisfies Meta<typeof AscentsPreview>
export default meta

type Story = StoryObj<typeof meta>

export const Both: Story = {}
export const OnlyMine: Story = { args: { community: [], count: 1 } }
export const OnlyOthers: Story = { args: { count: 3, mine: [] } }
export const Loading: Story = { args: { community: [], count: 0, mine: [] } }
export const None: Story = { args: { community: [], count: 0, mine: [], note: why('empty') } }
export const NotDownloaded: Story = { args: { community: [], count: 0, mine: [], note: why('notDownloaded') } }
export const Failed: Story = { args: { community: [], count: 0, mine: [], note: why('failed') } }
