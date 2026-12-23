import type { Meta, StoryObj } from '@storybook/react-native'
import { useState } from 'react'
import { Text, View } from 'react-native'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { useSharedValue } from 'react-native-reanimated'
import { ZoomView } from './ZoomView'

const BOX = { height: 480, width: 320 }

/** Its edges are drawn, so a pan that stops short of them or runs past shows. */
function Framed({ aspect }: { aspect: number }) {
  const drag = useSharedValue(0)
  const [zoomed, setZoomed] = useState(false)
  const [told, setTold] = useState('')
  return (
    <GestureHandlerRootView>
      <ZoomView
        aspect={aspect}
        box={BOX}
        drag={drag}
        onDismiss={() => setTold('dismissed')}
        onEnlarged={() => setTold('enlarged')}
        onTap={() => setTold('tapped')}
        onZoomed={setZoomed}
        zoomable
        zoomed={zoomed}
      >
        <View style={{ backgroundColor: '#000', flex: 1, justifyContent: 'center' }}>
          <View style={{ aspectRatio: aspect, backgroundColor: '#9549ba', borderColor: '#fff', borderWidth: 2 }} />
        </View>
      </ZoomView>
      <Text>{`${zoomed ? 'zoomed' : 'fit'} ${told}`}</Text>
    </GestureHandlerRootView>
  )
}

const meta = { args: { aspect: 4 / 3 }, component: Framed } satisfies Meta<typeof Framed>
export default meta

type Story = StoryObj<typeof meta>

export const Landscape: Story = {}
export const Panorama: Story = { args: { aspect: 4 } }
