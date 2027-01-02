import { MAX_STARTS, type PointType } from '@grnyte/shared/topo/editor/line'
import type { TopoEditor } from '@grnyte/shared/topo/editor/session'
import { m } from '../../../paraglide/messages'

/** The kinds of point in the order they stand in, with how many a line takes. */
const KINDS = [
  { most: MAX_STARTS, type: 'start' },
  { most: undefined, type: 'middle' },
  { most: 1, type: 'top' },
] as const satisfies readonly { most: number | undefined; type: PointType }[]

/** How many points of `type` the selected line has. */
export const countOf = (editor: TopoEditor, type: PointType) =>
  editor.currentLine?.points.filter((point) => point.type === type).length ?? 0

export const isFull = (editor: TopoEditor, type: PointType) =>
  countOf(editor, type) >= (KINDS.find((kind) => kind.type === type)?.most ?? Infinity)

export interface KindButtonProps {
  disabled: boolean
  label: string
  on: boolean
  onPress: () => void
  /** For a screen reader, which hears the state from the button. */
  said: string
  testID: string
}

/** The kind that a finger on the photo places. None once the line has all it takes, by a redo too. */
export function kindOn(editor: TopoEditor): PointType | undefined {
  const { currentLine, pointType } = editor
  return pointType == null || currentLine == null || isFull(editor, pointType) ? undefined : pointType
}

/** A press on the button of `type`: on, or off when it was. A selected point would look like the next target. */
export function pressKind(editor: TopoEditor, type: PointType) {
  const next = kindOn(editor) === type ? undefined : type
  editor.selectedPointId = undefined
  editor.pointType = next
}

const NAMES = { middle: m.topos_middle, start: m.topos_start, top: m.topos_top }

/** The button of each kind: its name with how many the line has. Without a photo none can be pressed. */
export const kindButtons = (editor: TopoEditor, drawable: boolean): KindButtonProps[] =>
  KINDS.map(({ most, type }) => {
    const count = countOf(editor, type)
    const name = NAMES[type]()
    return {
      disabled: !drawable || editor.currentLine == null || isFull(editor, type),
      label: `${name} ${most === MAX_STARTS ? `${count}/${most}` : count}`,
      on: kindOn(editor) === type,
      onPress: () => pressKind(editor, type),
      said: `${name}, ${most == null ? count : m.common_position({ position: count, total: most })}`,
      testID: `topoKind-${type}`,
    }
  })
