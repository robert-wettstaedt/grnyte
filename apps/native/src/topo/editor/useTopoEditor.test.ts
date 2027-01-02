import { EMPTY, TopoEditor } from '@grnyte/shared/topo/editor/session'
import { expect, test, vi } from 'vitest'
import { editorStore } from './useTopoEditor'

test('the last state is there at once, and whoever listens hears of it until they leave', () => {
  const store = editorStore()
  const heard = vi.fn()
  const leave = store.subscribe(heard)
  store.set({ ...EMPTY, topoId: 4 })
  expect(store.get().topoId).toBe(4)
  expect(heard).toHaveBeenCalledTimes(1)
  leave()
  store.set(EMPTY)
  expect(heard).toHaveBeenCalledTimes(1)
})

test('two edits in a row, each by an editor of its own, both stay', () => {
  const store = editorStore({ ...EMPTY, topoId: 1 })
  const editor = () => new TopoEditor(() => [], store)
  editor().addLine(7)
  editor().pointType = 'start'
  editor().place(0.2, 0.8)
  editor().place(0.6, 0.8)
  expect(editor().currentLine?.points.map(({ x }) => x)).toEqual([0.2, 0.6])
})
