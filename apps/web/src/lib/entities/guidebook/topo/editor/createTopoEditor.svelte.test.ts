import { createConflicts, type ConflictSide } from '$lib/components/forms/seed/conflicts.svelte'
import type { EditLine } from '@grnyte/shared/topo/editor/line'
import { convertPathToPoints } from '@grnyte/shared/topo/path'
import { flushSync } from 'svelte'
import { expect, it } from 'vitest'
import { createTopoEditor } from './editor.svelte'

const line = (routeFk: number, path = 'M0.1,0.9 L0.2,0.1 Z'): EditLine => ({
  path,
  points: convertPathToPoints(path).map((point, i) => ({ ...point, id: `${routeFk}-${i}` })),
  routeFk,
  topType: 'top',
})

it('wakes what reads it, and lets an effect that writes what is there come to rest', () => {
  const committed = [line(1)]
  const editor = createTopoEditor(() => committed)
  const seen: [number | undefined, boolean, number | undefined][] = []
  const stop = $effect.root(() => {
    const x = $derived(editor.currentLines[0]?.points[0].x)
    $effect(() => {
      seen.push([x, editor.canUndo, editor.selectedRouteFk])
      if (editor.topoId === 1) editor.selectRoute(1)
    })
  })
  flushSync()
  editor.topoId = 1
  flushSync()
  editor.movePointBy('1-0', 0.1, 0)
  flushSync()
  stop()

  expect(seen).toEqual([
    [undefined, false, undefined],
    [0.1, false, undefined],
    [0.1, false, 1],
    [0.2, false, 1],
  ])
})

it('shows the device’s line for a conflicting route on Theirs, out of the save, and the drawn one again on Mine', () => {
  const committed = [line(1), line(2, 'M0.3,0.9 L0.3,0.2 Z')]
  const editor = createTopoEditor(() => committed)
  const mine = { path: 'M0.1,0.9 L0.5,0.5 Z', routeFk: 1, topType: 'top' as const }
  editor.restore(1, [
    {
      changes: [
        { line: { path: mine.path, topType: 'top' }, routeFk: 1 },
        { line: { path: 'M0.6,0.9 L0.6,0.1 Z', topType: 'top' }, routeFk: 2 },
      ],
    },
  ])

  const conflicts = createConflicts(() => editor.deviceLines(1) ?? false)
  conflicts.add([{ at: null, by: 4, field: 'lines', line: 1 }], true)
  const pick = (side: ConflictSide) => conflicts.view('lines', editor.lineAccess(1, 1), 1)?.pick(side)

  pick('theirs')

  expect(editor.savedLinesFor(1)).toContainEqual({ path: line(1).path, routeFk: 1, topType: 'top' })
  expect(editor.touchedFor(1)).toEqual([2])
  expect(editor.changesFor(1)).toEqual([
    {
      line: { path: 'M0.6,0.9 L0.6,0.1 Z', topType: 'top' },
      routeFk: 2,
      was: { path: 'M0.3,0.9 L0.3,0.2 Z', topType: 'top' },
    },
  ])
  expect(conflicts.view('lines', editor.lineAccess(1, 1), 1)?.other).toEqual({ path: mine.path, topType: 'top' })

  pick('mine')

  expect(editor.savedLinesFor(1)).toContainEqual(mine)
  expect(editor.touchedFor(1)).toEqual([1, 2])
})
