import { EMPTY, TopoEditor } from '@grnyte/shared/topo/editor/session'
import { convertPathToPoints } from '@grnyte/shared/topo/path'
import { expect, test } from 'vitest'
import { editorStore } from '../../useTopoEditor'
import { begin, lift, move, shareOf } from './strokes'

const DRAWN = { height: 300, width: 400 }
/** Line 1 is selected: one start, a middle, a top. Line 2 starts at (0.8, 0.8). */
function editing() {
  const lines = ['M0.2,0.8 L0.3,0.5 L0.3,0.2 Z', 'M0.8,0.8 L0.8,0.2 Z'].map((path, index) => ({
    points: convertPathToPoints(path),
    routeFk: index + 1,
    topType: 'top' as const,
  }))
  const editor = new TopoEditor(() => lines, editorStore({ ...EMPTY, selectedRouteFk: 1, topoId: 1 }))
  begin(editor, 1, DRAWN)
  return editor
}
/** In dp from the middle. */
const dp = (x: number, y: number) => ({ x: (x - 0.5) * DRAWN.width, y: (y - 0.5) * DRAWN.height })
const points = (editor: TopoEditor) => editor.currentLine?.points.map(({ x, y }) => [x, y]) ?? []

test('a finger beside the photo means its edge', () => {
  expect(shareOf({ x: -900, y: 0 }, DRAWN)).toEqual({ x: 0, y: 0.5 })
})

test('a placed point lands where it was shown', () => {
  const editor = editing()
  editor.pointType = 'middle'
  const at = dp(0.5, 0.5)
  expect(move(editor, { kind: 'place' }, at, at, DRAWN)).toMatchObject({ adds: true, focus: { x: 0.5, y: 0.5 } })
  expect(points(editor)).toHaveLength(3)
  lift(editor, { kind: 'place' }, at, false, DRAWN)
  expect(points(editor)).toContainEqual([0.5, 0.5])
  expect(editor.pointType).toBe('middle')
})

test('the second start switches the kind off, and the next finger adds neither a point nor a step', () => {
  const editor = editing()
  editor.pointType = 'start'
  lift(editor, { kind: 'place' }, dp(0.5, 0.8), false, DRAWN)
  expect(editor.pointType).toBeUndefined()
  editor.undo()
  expect(editor.canUndo).toBe(false)
})

test('a place near the hold of another line is that hold, with a ring around it', () => {
  const editor = editing()
  editor.pointType = 'start'
  const at = dp(0.82, 0.8)
  const aim = move(editor, { kind: 'place' }, at, at, DRAWN)
  expect([aim?.focus.x, aim?.ring?.x]).toEqual([0.8, 0.8])
})

test('a finger that would select a point adds none', () => {
  const editor = editing()
  editor.pointType = 'start'
  const at = dp(0.3, 0.51)
  expect(move(editor, { kind: 'place' }, at, at, DRAWN)).toMatchObject({ adds: false, ring: { x: 0.3, y: 0.5 } })
})

test('the reach for a hold shrinks with the zoom', () => {
  const editor = editing()
  editor.pointType = 'start'
  const at = dp(0.84, 0.8)
  expect(move(editor, { kind: 'place' }, at, at, DRAWN)?.ring).toBeDefined()
  begin(editor, 2, DRAWN)
  expect(move(editor, { kind: 'place' }, at, at, DRAWN)?.ring).toBeUndefined()
})

test('a dragged point is one step to undo, however often it moved', () => {
  const editor = editing()
  const id = editor.currentLine?.points[1].id ?? ''
  for (const y of [0.52, 0.54, 0.6]) move(editor, { id, kind: 'point' }, dp(0.3, 0.5), dp(0.4, y), DRAWN)
  lift(editor, { id, kind: 'point' }, dp(0.4, 0.6), true, DRAWN)
  expect(points(editor)[1]).toEqual([0.4, expect.closeTo(0.6)])
  editor.undo()
  expect(points(editor)[1]).toEqual([0.3, 0.5])
  expect(editor.canUndo).toBe(false)
})

test('the line goes with the finger as a whole', () => {
  const editor = editing()
  move(editor, { kind: 'line' }, dp(0.3, 0.4), dp(0.4, 0.4), DRAWN)
  expect(points(editor).map(([x]) => x)).toEqual([0.3, 0.4, 0.4].map((x) => expect.closeTo(x)))
})

test('a tap selects a point and adds one at a +, without a tap neither happens', () => {
  const editor = editing()
  const id = editor.currentLine?.points[1].id ?? ''
  const plus = { afterId: id, kind: 'insert', x: 0.3, y: 0.35 } as const
  lift(editor, { id, kind: 'point' }, dp(0.3, 0.5), true, DRAWN)
  lift(editor, plus, dp(0.3, 0.35), true, DRAWN)
  expect([editor.selectedPointId, points(editor).length]).toEqual([undefined, 3])
  lift(editor, { id, kind: 'point' }, dp(0.3, 0.5), false, DRAWN)
  expect(editor.selectedPointId).toBe(id)
  lift(editor, plus, dp(0.3, 0.35), false, DRAWN)
  expect(points(editor)[2]).toEqual([0.3, 0.35])
})
