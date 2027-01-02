import type { EditLine } from '@grnyte/shared/topo/editor/line'
import { EMPTY, type EditorState } from '@grnyte/shared/topo/editor/session'
import { anchorX } from '@grnyte/shared/topo/order'
import { convertPathToPoints } from '@grnyte/shared/topo/path'
import { useState, type ComponentProps } from 'react'
import { nothing } from '../../auth/story.harness'
import type { LineInput } from '../drawing/draw'
import { LINES } from '../drawing/stories.fixture'
import { TopoEditorView } from './TopoEditorView'
import { useTopoEditor } from './useTopoEditor'

const NAMES = ['Arc of the roof', 'Left of it', 'Two hands', 'Unnamed', 'The hard one']
const GRADES = ['5A', '6C', '7B', undefined, '8A']
const COMMITTED: EditLine[] = LINES.map(({ id, points, topType }) => ({ points, routeFk: id, topType }))
const THEIRS: LineInput = {
  ghost: true,
  gradeFk: LINES[1].gradeFk,
  id: -2,
  points: convertPathToPoints('M0.15,0.8 L0.4,0.6 L0.42,0.3 Z'),
  topType: 'top',
}

const CHANGED = Date.now() - 120_000

export type StoryProps = Partial<Omit<ComponentProps<typeof TopoEditorView>, 'conflict' | 'editor' | 'lines'>> & {
  conflict?: boolean
  name?: string
  /** A point of the selected line, by its place. */
  point?: number
  start?: Partial<EditorState>
}

/** The editor over lines that only the story holds. Everything works but the page around it. */
export function EditorStory({ conflict = false, name, point, start, ...props }: StoryProps) {
  const selected = start?.selectedRouteFk
  const editor = useTopoEditor(() => COMMITTED, {
    ...EMPTY,
    selectedPointId: point == null ? undefined : LINES.find(({ id }) => id === selected)?.points[point]?.id,
    topoId: 1,
    ...start,
  })
  const [side, setSide] = useState<'mine' | 'theirs'>('mine')
  const order = [...editor.currentLines].sort((a, b) => anchorX(a) - anchorX(b))
  const lines = editor.currentLines.map(({ points, routeFk, topType }): LineInput => ({
    gradeFk: LINES.find(({ id }) => id === routeFk)?.gradeFk,
    id: routeFk,
    number: order.findIndex((line) => line.routeFk === routeFk) + 1,
    points,
    topType,
  }))
  const at = editor.selectedRouteFk
  return (
    <TopoEditorView
      onEditRoute={nothing}
      onRoutes={() => editor.selectRoute(2)}
      topo={{ height: 3000, path: '/topo.jpg', width: 3000 }}
      {...props}
      conflict={conflict ? { at: CHANGED, author: 'Anna', onPick: setSide, ready: true, side, you: false } : undefined}
      editor={editor}
      lines={conflict ? [THEIRS, ...lines] : lines}
      route={
        at == null
          ? undefined
          : { grade: GRADES[at - 1] ?? '—', gradeId: LINES[at - 1].gradeFk, name: name ?? NAMES[at - 1] }
      }
    />
  )
}
