import { EMPTY } from '@grnyte/shared/topo/editor/session'
import type { Meta, StoryObj } from '@storybook/react-native'
import type { ComponentProps } from 'react'
import { nothing } from '../../../auth/story.harness'
import { LINES } from '../../drawing/stories.fixture'
import { useTopoEditor } from '../useTopoEditor'
import { LinePanel } from './LinePanel'

const LINE = LINES[1]

/** The tools of one line, which a press changes. */
function OfLine({ selected, ...props }: Omit<ComponentProps<typeof LinePanel>, 'editor'> & { selected: boolean }) {
  const editor = useTopoEditor(() => [{ points: LINE.points, routeFk: LINE.id, topType: LINE.topType }], {
    ...EMPTY,
    selectedPointId: selected ? LINE.points[1].id : undefined,
    selectedRouteFk: LINE.id,
    topoId: 1,
  })
  return <LinePanel {...props} editor={editor} />
}

const meta = {
  args: {
    drawable: true,
    onEditRoute: nothing,
    route: { grade: '6C', gradeId: 9, name: 'Left of it' },
    selected: false,
  },
  component: OfLine,
} satisfies Meta<typeof OfLine>
export default meta

type Story = StoryObj<typeof meta>

export const NoPoint: Story = {}
/** The bin is for the selected point. */
export const PointSelected: Story = { args: { selected: true } }
/** Nothing can be drawn. */
export const NoPhoto: Story = { args: { drawable: false } }
export const Conflict: Story = {
  args: {
    conflict: {
      at: Date.parse('2026-12-30T10:00:00Z'),
      author: 'Anna',
      onPick: nothing,
      ready: true,
      side: 'mine',
      you: false,
    },
  },
}
