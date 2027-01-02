import { EMPTY, TopoEditor } from '@grnyte/shared/topo/editor/session'
import { convertPathToPoints } from '@grnyte/shared/topo/path'
import { expect, test } from 'vitest'
import { editorStore } from '../useTopoEditor'
import { countOf, isFull, kindButtons, kindOn, pressKind } from './kinds'

const editing = (path: string) =>
  new TopoEditor(
    () => [{ points: convertPathToPoints(path), routeFk: 1, topType: 'top' }],
    editorStore({ ...EMPTY, selectedRouteFk: 1, topoId: 1 }),
  )

test('a press switches a kind on, a second one off, and another kind takes over', () => {
  const editor = editing('M0.2,0.8 L0.3,0.5')
  pressKind(editor, 'start')
  expect(kindOn(editor)).toBe('start')
  pressKind(editor, 'middle')
  expect(kindOn(editor)).toBe('middle')
  pressKind(editor, 'middle')
  expect(kindOn(editor)).toBeUndefined()
})

test('a press leaves no point selected', () => {
  const editor = editing('M0.2,0.8 L0.3,0.5')
  editor.selectPoint(editor.currentLine?.points[0].id)
  pressKind(editor, 'middle')
  expect(editor.selectedPointId).toBeUndefined()
})

test('two starts and one top are all a line takes, middles never run out', () => {
  const editor = editing('M0.2,0.8 L0.3,0.5 L0.3,0.2 Z')
  expect([countOf(editor, 'start'), countOf(editor, 'middle'), countOf(editor, 'top')]).toEqual([1, 1, 1])
  expect([isFull(editor, 'start'), isFull(editor, 'middle'), isFull(editor, 'top')]).toEqual([false, false, true])
})

test('a kind that a redo fills is off', () => {
  const editor = editing('M0.2,0.8 L0.3,0.5')
  pressKind(editor, 'start')
  editor.place(0.5, 0.8)
  expect(kindOn(editor)).toBeUndefined()
  editor.undo()
  expect(kindOn(editor)).toBe('start')
  editor.redo()
  expect(kindOn(editor)).toBeUndefined()
})

test('without a line there is nothing to place on', () => {
  const editor = editing('M0.2,0.8 L0.3,0.5')
  editor.pointType = 'middle'
  editor.selectedRouteFk = undefined
  expect(kindOn(editor)).toBeUndefined()
})

test('the buttons count, say their count in words, and none can be pressed without a photo', () => {
  const editor = editing('M0.2,0.8 L0.3,0.5 L0.3,0.2 Z')
  expect(kindButtons(editor, true).map(({ disabled, label }) => [label, disabled])).toEqual([
    ['Start 1/2', false],
    ['Middle 1', false],
    ['Top 1', true],
  ])
  expect(kindButtons(editor, true)[0].said).toBe('Start, 1 of 2')
  expect(kindButtons(editor, false).every(({ disabled }) => disabled)).toBe(true)
})
