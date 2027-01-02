import type { Meta, StoryObj } from '@storybook/react-native'
import { useState } from 'react'
import { View } from 'react-native'
import { nothing } from '../../../auth/story.harness'
import { ActionButton } from '../../../auth/ui/ActionButton'
import { aFile, withMedia } from '../../../media/stories.fixture'
import { withCard, withPage } from '../../card/withCard.fixture'
import { PhotoStrip } from './PhotoStrip'

const meta = {
  args: { files: [aFile({ id: 'a' })], onOpen: nothing },
  component: PhotoStrip,
  decorators: [withMedia, withCard, withPage],
} satisfies Meta<typeof PhotoStrip>
export default meta
type Story = StoryObj<typeof meta>

const upright = (id: string) => aFile({ aspect: 3 / 4, id })
const video = aFile({ aspect: undefined, guid: 'v', id: 'v', path: '' })

export const One: Story = {}
export const OneUpright: Story = { args: { files: [upright('a')] } }
export const Two: Story = { args: { files: [aFile({ id: 'a' }), upright('b')] } }
export const Video: Story = { args: { files: [video] } }
export const Several: Story = { args: { files: [aFile({ aspect: 9 / 16, id: 'a' }), video, aFile({ id: 'c' })] } }
/** Two of them would just fill a phone's card: a part of the third shows. */
export const ThreeUpright: Story = { args: { files: [upright('a'), upright('b'), upright('c')] } }

const climber = (name: string, aspect: number) => aFile({ aspect, id: name, path: `/climber-${name}.jpg` })
const CLIMBERS = [climber('upright', 3 / 4), climber('tall', 9 / 16), climber('wide', 4 / 3)]
/** Upright photos with the climber near the top, to see what the cut around the centre keeps. */
export const OneClimber: Story = { args: { files: CLIMBERS.slice(0, 1) } }
export const OneTallClimber: Story = { args: { files: CLIMBERS.slice(1, 2) } }
export const TwoClimbers: Story = { args: { files: CLIMBERS.slice(0, 2) } }
export const SeveralClimbers: Story = { args: { files: CLIMBERS } }

const POOL = [aFile({ id: 'a' }), upright('b'), video, aFile({ id: 'd' }), upright('e')]

/** A photo joins or leaves by a sync, at the front, in the middle or at the end. */
export const Changing: Story = {
  render: function Changing(args) {
    const [files, setFiles] = useState(POOL.slice(1, 3))
    const has = (id: string) => files.some((file) => file.id === id)
    const toggle = (id: string) =>
      setFiles(has(id) ? files.filter((file) => file.id !== id) : POOL.filter((file) => file.id === id || has(file.id)))
    return (
      <View>
        <PhotoStrip {...args} files={files} />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, padding: 12 }}>
          {POOL.map(({ id }) => (
            <ActionButton inline key={id} label={id} onPress={() => toggle(id)} small testID={`toggle-${id}`} />
          ))}
        </View>
      </View>
    )
  },
}
