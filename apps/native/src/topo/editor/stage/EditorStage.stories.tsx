import { EMPTY } from '@grnyte/shared/topo/editor/session'
import type { Meta, StoryObj } from '@storybook/react-native'
import { useState, type ComponentProps } from 'react'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { withMedia } from '../../../media/stories.fixture'
import { LINES } from '../../drawing/stories.fixture'
import { useTopoEditor } from '../useTopoEditor'
import { EditorStage } from './EditorStage'

const BOX = { height: 560, width: 360 }

/** The photo without the tools below it. */
function Alone(props: Omit<ComponentProps<typeof EditorStage>, 'arrived' | 'box' | 'editor' | 'lines' | 'onArrived'>) {
  const editor = useTopoEditor(() => LINES.map(({ id, points, topType }) => ({ points, routeFk: id, topType })), {
    ...EMPTY,
    selectedRouteFk: 2,
    topoId: 1,
  })
  const [arrived, setArrived] = useState(false)
  const lines = editor.currentLines.map(({ points, routeFk, topType }, index) => ({
    gradeFk: LINES[index]?.gradeFk,
    id: routeFk,
    points,
    topType,
  }))
  return (
    <GestureHandlerRootView style={{ ...BOX, backgroundColor: '#000' }}>
      <EditorStage {...props} arrived={arrived} box={BOX} editor={editor} lines={lines} onArrived={setArrived} />
    </GestureHandlerRootView>
  )
}

const meta = {
  args: { room: BOX.height, topo: { height: 3000, path: '/topo.jpg', width: 3000 } },
  component: Alone,
  decorators: [withMedia],
} satisfies Meta<typeof Alone>
export default meta

type Story = StoryObj<typeof meta>

export const AllOfTheRoom: Story = {}
/** Above tools that take most of it: the photo is moved and made smaller. */
export const LittleRoom: Story = { args: { room: 200 } }
export const Notice: Story = { args: { notice: 'Saving failed. Your lines are still here, so you can save again.' } }
