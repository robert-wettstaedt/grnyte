import type { Meta, StoryObj } from '@storybook/react-native'
import { useState } from 'react'
import { Button } from 'react-native'
import { FILES, withMedia } from '../../../media/stories.fixture'
import { GroupPage } from '../../../ui/group.fixture'
import { readNotice } from '../../../ui/notice/readNotice'
import { MediaSection } from './MediaSection'

const nothing = () => undefined

const meta = {
  args: { files: FILES, insets: { left: 0, right: 0 }, onOpen: nothing },
  component: MediaSection,
  decorators: [
    (Story) => (
      <GroupPage>
        <Story />
      </GroupPage>
    ),
    withMedia,
  ],
} satisfies Meta<typeof MediaSection>
export default meta

type Story = StoryObj<typeof meta>

export const Files: Story = {}
export const One: Story = { args: { files: FILES.slice(0, 1) } }
/** The second file goes and comes back. */
export const Changing: Story = {
  render: function Changing({ files, ...args }) {
    const [gone, setGone] = useState(false)
    return (
      <>
        <MediaSection {...args} files={gone ? files.filter((_, index) => index !== 1) : files} />
        <Button onPress={() => setGone(!gone)} testID="change" title={gone ? 'Add' : 'Remove'} />
      </>
    )
  },
}
export const Loading: Story = { args: { files: [], loading: true } }
export const NotDownloaded: Story = { args: { files: [], note: readNotice('notDownloaded', nothing) } }
export const Failed: Story = { args: { files: [], note: readNotice('failed', nothing) } }
