import type { Meta, StoryObj } from '@storybook/react-native'
import type { ComponentProps } from 'react'
import { View } from 'react-native'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { useSharedValue } from 'react-native-reanimated'
import { aFile, withMedia } from '../../stories.fixture'
import { MediaPage } from './MediaPage'

const BOX = { height: 480, width: 320 }

function Framed(props: Omit<ComponentProps<typeof MediaPage>, 'drag'>) {
  const drag = useSharedValue(0)
  return (
    <GestureHandlerRootView>
      <View style={{ ...BOX, backgroundColor: '#000' }}>
        <MediaPage {...props} drag={drag} />
      </View>
    </GestureHandlerRootView>
  )
}

const meta = {
  args: { box: BOX, file: aFile(), onDismiss: () => {}, onTap: () => {}, onZoomed: () => {}, zoomed: false },
  component: Framed,
  decorators: [withMedia],
} satisfies Meta<typeof Framed>
export default meta

type Story = StoryObj<typeof meta>
const video = { aspect: undefined, path: '' }

export const Photo: Story = {}
export const Failed: Story = { args: { file: aFile({ path: '/fail.jpg' }) } }
export const VideoPreparing: Story = { args: { file: aFile({ ...video, guid: 'p', readiness: 'pending' }) } }
export const VideoUnavailable: Story = { args: { file: aFile({ ...video, guid: 'u', readiness: 'failed' }) } }
