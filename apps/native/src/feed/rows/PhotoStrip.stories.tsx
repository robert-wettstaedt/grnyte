import type { Meta, StoryObj } from '@storybook/react-native'
import { nothing } from '../../auth/story.harness'
import { aFile, withMedia } from '../../media/stories.fixture'
import { withCard, withPage } from '../card/withCard.fixture'
import { PhotoStrip } from './PhotoStrip'

const meta = {
  args: { files: [aFile({ id: 'a' })], onOpen: nothing },
  component: PhotoStrip,
  decorators: [withMedia, withCard, withPage],
} satisfies Meta<typeof PhotoStrip>
export default meta
type Story = StoryObj<typeof meta>

export const One: Story = {}
export const Several: Story = {
  args: {
    files: [aFile({ aspect: 9 / 16, id: 'a' }), aFile({ aspect: undefined, guid: 'v', id: 'v' }), aFile({ id: 'c' })],
  },
}
