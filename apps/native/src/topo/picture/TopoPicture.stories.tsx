import type { Meta, StoryObj } from '@storybook/react-native'
import { View } from 'react-native'
import { withMedia, withMediaOffline } from '../../media/stories.fixture'
import { LINES } from '../drawing/stories.fixture'
import { TopoPicture } from './TopoPicture'

const PHOTO = { height: 3000, path: '/topo.jpg', width: 4000 }
// The web's page numbers no line.
const lines = LINES.map((line) => ({ ...line, number: undefined }))

const meta = {
  args: { lines, marked: 2, onOpen: () => undefined, topo: PHOTO },
  component: TopoPicture,
  decorators: [
    (Story) => (
      <View style={{ padding: 16 }}>
        <Story />
      </View>
    ),
    withMedia,
  ],
} satisfies Meta<typeof TopoPicture>
export default meta

type Story = StoryObj<typeof meta>

export const Wide: Story = {}
export const Upright: Story = { args: { topo: { ...PHOTO, height: 4000, width: 3000 } } }
export const OneLine: Story = { args: { lines: lines.slice(1, 2) } }
export const AnotherLine: Story = { args: { marked: 5 } }
/** 4:3 until the photo tells its shape. */
export const NoStoredSize: Story = { args: { topo: { ...PHOTO, height: undefined, width: undefined } } }
export const PhotoMissing: Story = { args: { topo: { ...PHOTO, path: '/fail.jpg' } } }
export const Offline: Story = { args: { topo: { ...PHOTO, path: '/fail.jpg' } }, decorators: [withMediaOffline] }
/** It stands still in a row of a list. */
export const InARow: Story = { args: { marked: undefined, onOpen: undefined } }
export const InARowUpright: Story = {
  args: { marked: undefined, onOpen: undefined, topo: { ...PHOTO, height: 4000, width: 3000 } },
}
export const InARowOffline: Story = {
  args: { marked: undefined, onOpen: undefined, topo: { ...PHOTO, path: '/fail.jpg' } },
  decorators: [withMediaOffline],
}
