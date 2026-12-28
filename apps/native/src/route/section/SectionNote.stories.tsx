import type { Meta, StoryObj } from '@storybook/react-native'
import { View } from 'react-native'
import { groupRow, useGroupColors } from '../../ui/group'
import { GroupPage } from '../../ui/group.fixture'
import { readNotice } from '../../ui/notice/readNotice'
import { SectionNote } from './SectionNote'

const nothing = () => undefined

const meta = {
  args: { title: 'No opinions yet' },
  component: SectionNote,
  render: function InItsCard(args) {
    const { group } = useGroupColors()
    return (
      <GroupPage>
        <View style={[groupRow(true, true), { backgroundColor: group }]}>
          <SectionNote {...args} />
        </View>
      </GroupPage>
    )
  },
} satisfies Meta<typeof SectionNote>
export default meta

type Story = StoryObj<typeof meta>

export const None: Story = {}
export const NotDownloaded: Story = { args: readNotice('notDownloaded', nothing) }
export const Failed: Story = { args: readNotice('failed', nothing) }
