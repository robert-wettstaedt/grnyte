import type { Meta, StoryObj } from '@storybook/react-native'
import type { ComponentProps } from 'react'
import { View } from 'react-native'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { useSharedValue } from 'react-native-reanimated'
import { FILES, withMedia } from '../stories.fixture'
import { PageList } from './PageList'

const BOX = { height: 480, width: 320 }

function Framed(props: Omit<ComponentProps<typeof PageList>, 'drag'>) {
  const drag = useSharedValue(0)
  return (
    <GestureHandlerRootView>
      <View style={{ ...BOX, backgroundColor: '#000' }}>
        <PageList {...props} drag={drag} />
      </View>
    </GestureHandlerRootView>
  )
}

const meta = {
  args: { box: BOX, files: FILES, onDismiss: () => {}, onPage: () => {}, onTap: () => {}, start: 0 },
  component: Framed,
  decorators: [withMedia],
} satisfies Meta<typeof Framed>
export default meta

type Story = StoryObj<typeof meta>

export const FirstPage: Story = {}
export const LaterPage: Story = { args: { start: 4 } }
