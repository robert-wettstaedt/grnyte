import { type EditLine } from '#topo/editor/line'
import { EMPTY, TopoEditor, type EditorState, type EditorStore } from '#topo/editor/session'
import { convertPathToPoints } from '#topo/path'
import { describe, expect, it, vi } from 'vitest'

/** A stored path the editor would not write back byte for byte: `was` must carry this text. */
const NON_CANONICAL_PATH = 'm0.3,0.9 l0.3,0.9 l0.4,0.1'

function memoryStore() {
  let state: EditorState = EMPTY
  const set = vi.fn((next: EditorState) => void (state = next))
  return { get: () => state, set } satisfies EditorStore
}

const editorOver = (committedFor: (topoId: number) => EditLine[] | undefined) =>
  new TopoEditor(committedFor, memoryStore())

/** A fresh editor over an empty topo (id 1), plus its committed store. */
function setup(committed: EditLine[] = []) {
  const store: Record<number, EditLine[]> = { 1: committed }
  const editor = editorOver((id) => store[id] ?? [])
  editor.topoId = 1
  return { editor, store }
}

/** A line with a start and two middles: three undoable placements on one route. */
function threePoints(lastY: number) {
  const { editor } = setup()
  editor.addLine(42)
  editor.pointType = 'start'
  editor.place(0.4, 0.8)
  editor.pointType = 'middle'
  editor.place(0.45, 0.5)
  editor.place(0.46, lastY)
  return editor
}

describe('TopoEditor', () => {
  it('draws a line and serializes it for save', () => {
    const { editor } = setup()
    editor.addLine(42)
    editor.pointType = 'start'
    editor.place(0.5, 0.9)
    editor.pointType = 'top'
    editor.place(0.5, 0.1)

    expect(editor.savedLinesFor(1)).toEqual([{ path: 'M0.5,0.9 L0.5,0.1 Z', routeFk: 42, topType: 'top' }])
  })

  it('is dirty after an edit and clean after discard', () => {
    const { editor } = setup()
    expect(editor.dirty).toBe(false)
    editor.addLine(42)
    editor.pointType = 'start'
    editor.place(0.4, 0.8)
    expect(editor.dirty).toBe(true)
    editor.discard()
    expect(editor.dirty).toBe(false)
  })

  it('undoes and redoes point placement', () => {
    const { editor } = setup()
    editor.addLine(42)
    editor.pointType = 'start'
    editor.place(0.4, 0.8)
    editor.pointType = 'middle'
    editor.place(0.45, 0.5)
    expect(editor.currentLine?.points).toHaveLength(2)

    editor.undo()
    expect(editor.currentLine?.points).toHaveLength(1)
    editor.redo()
    expect(editor.currentLine?.points).toHaveLength(2)
  })

  it('caps starts at two and the top at one', () => {
    const { editor } = setup()
    editor.addLine(42)
    editor.pointType = 'start'
    editor.place(0.3, 0.9)
    editor.place(0.5, 0.9)
    editor.place(0.7, 0.9) // ignored: third start
    editor.pointType = 'top'
    editor.place(0.5, 0.2)
    editor.place(0.5, 0.1) // replaces the top, not a second one

    const points = editor.currentLine!.points
    expect(points.filter((p) => p.type === 'start')).toHaveLength(2)
    expect(points.filter((p) => p.type === 'top')).toHaveLength(1)
    expect(points.find((p) => p.type === 'top')).toMatchObject({ x: 0.5, y: 0.1 })
  })

  it('keeps the redo stack through a no-op stroke (tap that never mutates)', () => {
    const { editor } = setup()
    editor.addLine(42)
    editor.pointType = 'start'
    editor.place(0.4, 0.8)
    editor.pointType = 'middle'
    editor.place(0.45, 0.5)
    editor.undo()
    expect(editor.canRedo).toBe(true)
    // Press-release with no movement: a snapshot is begun then discarded, redo must survive.
    editor.beginStroke()
    editor.endStroke()
    expect(editor.canRedo).toBe(true)
  })

  it('records exactly one undo step for a multi-move drag gesture', () => {
    const { editor } = setup()
    editor.addLine(42)
    editor.pointType = 'start'
    editor.place(0.4, 0.8)
    const pointId = editor.currentLine!.points[0].id
    editor.beginStroke()
    editor.dragPoint(pointId, 0.6, 0.6)
    editor.dragPoint(pointId, 0.7, 0.7) // same gesture: no extra snapshot
    editor.endStroke()
    // Asserted before the undo as well, or the drag could write anything and this would still pass.
    expect(editor.currentLine?.points[0]).toMatchObject({ x: 0.7, y: 0.7 })
    editor.undo()
    expect(editor.currentLine?.points[0]).toMatchObject({ x: 0.4, y: 0.8 })
  })

  it('drags a point where it was asked, over a distance shorter than the snap radius', () => {
    // The dragged point is excluded from its own snap search. Without that it catches its old
    // position and the drag does nothing.
    const { editor } = setup()
    editor.addLine(42)
    editor.pointType = 'start'
    editor.place(0.5, 0.5)
    const pointId = editor.currentLine!.points[0].id

    editor.beginStroke()
    editor.dragPoint(pointId, 0.505, 0.505)

    expect(editor.currentLine!.points[0]).toMatchObject({ x: 0.505, y: 0.505 })
  })

  it('ignores a middle insert aimed at a point on no line', () => {
    // The guarded branch, which the happy-path test below never reaches: without it the neighbour
    // lookup dereferences a line that was never found.
    const { editor } = setup()
    editor.addLine(42)
    editor.pointType = 'start'
    editor.place(0.5, 0.5)

    editor.insertMiddleAfter('not-a-point', 0.2, 0.2)

    expect(editor.currentLine!.points).toHaveLength(1)
  })

  it('undoes and redoes more than one step, and can undo again after a redo', () => {
    const editor = threePoints(0.4)
    expect(editor.currentLine?.points).toHaveLength(3)

    editor.undo()
    editor.undo()
    expect(editor.currentLine?.points).toHaveLength(1)
    expect(editor.canUndo).toBe(true)

    editor.redo()
    expect(editor.currentLine?.points).toHaveLength(2)
    editor.undo()
    expect(editor.currentLine?.points).toHaveLength(1)
    expect(editor.canRedo).toBe(true)
  })

  it('clears dirt on markSaved and drops the doc once committed catches up', () => {
    const { editor, store } = setup()
    editor.addLine(42)
    editor.pointType = 'start'
    editor.place(0.4, 0.8)
    expect(editor.isDirty(1)).toBe(true)
    editor.markSaved(1)
    // Dirty clears immediately, without waiting for the Zero echo into `committed`.
    expect(editor.isDirty(1)).toBe(false)
    expect(editor.syncedWithCommitted(1)).toBe(false)
    // Zero echoes the saved lines back: now the doc is safe to forget.
    store[1] = [{ points: [{ id: 'x', type: 'start', x: 0.4, y: 0.8 }], routeFk: 42, topType: 'top' }]
    expect(editor.syncedWithCommitted(1)).toBe(true)
  })

  it('selects a point (clearing place mode) and clears the selection on delete', () => {
    const { editor } = setup()
    editor.addLine(42)
    editor.pointType = 'start'
    editor.place(0.4, 0.8)
    const pointId = editor.currentLine!.points[0].id

    editor.selectPoint(pointId)
    expect(editor.selectedPoint?.id).toBe(pointId)
    expect(editor.pointType).toBeUndefined()

    editor.deletePoint(pointId)
    expect(editor.selectedPoint).toBeUndefined()
    expect(editor.currentLine?.points).toHaveLength(0)
  })

  it('snaps a placed point onto a nearby existing point', () => {
    const { editor } = setup()
    editor.addLine(1)
    editor.pointType = 'start'
    editor.place(0.5, 0.5)
    editor.addLine(2)
    editor.pointType = 'start'
    editor.place(0.505, 0.503) // within the snap radius of route 1's start

    const line2 = editor.currentLines.find((l) => l.routeFk === 2)
    expect(line2?.points[0]).toMatchObject({ x: 0.5, y: 0.5 })
  })

  it('honours a per-axis snap tolerance, so a tall photo still snaps in a circle on screen', () => {
    const { editor } = setup()
    editor.addLine(1)
    editor.pointType = 'start'
    editor.place(0.5, 0.5)

    // A 3:4 photo.
    editor.snapTolerance = { x: 0.02, y: 0.015 }
    editor.addLine(2)
    editor.pointType = 'start'
    // Inside x, outside y: an isotropic radius would have caught this.
    editor.place(0.5, 0.518)
    expect(editor.currentLines.find((l) => l.routeFk === 2)?.points[0]).toMatchObject({ x: 0.5, y: 0.518 })

    editor.addLine(3)
    editor.pointType = 'start'
    editor.place(0.518, 0.5)
    expect(editor.currentLines.find((l) => l.routeFk === 3)?.points[0]).toMatchObject({ x: 0.5, y: 0.5 })
  })

  it('reports the snap target so the stage can show it before the gesture commits', () => {
    const { editor } = setup()
    editor.addLine(1)
    editor.pointType = 'start'
    editor.place(0.5, 0.5)
    const startId = editor.currentLine!.points[0].id

    expect(editor.snapTargetAt(0.505, 0.503)?.id).toBe(startId)
    expect(editor.snapTargetAt(0.9, 0.9)).toBeUndefined()
    // The point being dragged never snaps to itself.
    expect(editor.snapTargetAt(0.5, 0.5, [startId])).toBeUndefined()
  })

  it('inserts a middle without snapping onto the two points it splits', () => {
    const { editor } = setup()
    editor.addLine(42)
    editor.pointType = 'start'
    editor.place(0.5, 0.6)
    editor.pointType = 'top'
    editor.place(0.5, 0.5)

    // A catchment reaching both neighbours must still leave the middle at the midpoint.
    editor.snapTolerance = { x: 0.08, y: 0.08 }
    const startId = editor.currentLine!.points[0].id
    editor.insertMiddleAfter(startId, 0.5, 0.55)

    const points = editor.currentLine!.points
    expect(points).toHaveLength(3)
    expect(points[1]).toMatchObject({ type: 'middle', x: 0.5, y: 0.55 })
  })

  it('does not snap when the tolerance is zero', () => {
    const { editor } = setup()
    editor.addLine(1)
    editor.pointType = 'start'
    editor.place(0.5, 0.5)

    editor.snapTolerance = { x: 0, y: 0 }
    editor.addLine(2)
    editor.pointType = 'start'
    editor.place(0.5001, 0.5001)
    expect(editor.currentLines.find((l) => l.routeFk === 2)?.points[0]).toMatchObject({ x: 0.5001, y: 0.5001 })
  })

  it('nudges a point by a delta without snapping, clamped to 0-1', () => {
    const { editor } = setup()
    editor.addLine(1)
    editor.pointType = 'start'
    editor.place(0.5, 0.5)
    editor.addLine(2)
    editor.pointType = 'start'
    editor.place(0.6, 0.5)
    const line2 = () => editor.currentLines.find((l) => l.routeFk === 2)!
    const pointId = line2().points[0].id

    // Nudged to within the snap radius of route 1's point: it must land exactly, not snap onto (0.5, 0.5).
    editor.movePointBy(pointId, -0.09, 0)
    expect(line2().points[0].x).toBeCloseTo(0.51)
    expect(line2().points[0].y).toBeCloseTo(0.5)

    // Clamp at the edge.
    editor.movePointBy(pointId, -1, -1)
    expect(line2().points[0]).toMatchObject({ x: 0, y: 0 })
  })

  it('coalesces a held nudge burst into one undo step', () => {
    const { editor } = setup()
    editor.addLine(42)
    editor.pointType = 'start'
    editor.place(0.4, 0.8)
    const pointId = editor.currentLine!.points[0].id

    editor.selectPoint(pointId)
    editor.beginStroke() // the first, non-repeat key press opens the undo step
    editor.movePointBy(pointId, 0.01, 0)
    editor.movePointBy(pointId, 0.01, 0) // auto-repeats: no new undo steps
    editor.movePointBy(pointId, 0.01, 0)
    expect(editor.currentLine!.points[0].x).toBeCloseTo(0.43)

    editor.undo() // one step reverts the whole burst
    expect(editor.currentLine?.points[0]).toMatchObject({ x: 0.4, y: 0.8 })
  })
})

/**
 * The route-deletion purge. A line pointing at a route that no longer exists fails `saveTopoLines`
 * on the foreign key, so it has to leave the working doc, both history stacks and the snapshot an
 * in-flight gesture is holding.
 */
describe('TopoEditor route deletion', () => {
  /** Two drawn lines on topo 1, route 7 second, with the editor left on route 42. */
  function drawTwo() {
    const { editor } = setup()
    editor.addLine(42)
    editor.pointType = 'start'
    editor.place(0.4, 0.8)
    editor.addLine(7)
    editor.pointType = 'start'
    editor.place(0.6, 0.8)
    editor.selectRoute(42)
    return editor
  }

  const pointOf = (editor: TopoEditor, routeFk: number) =>
    editor.currentLines.find((l) => l.routeFk === routeFk)!.points[0]

  it('drops the route from the working doc', () => {
    const editor = drawTwo()

    editor.removeRouteEverywhere(7)

    expect(editor.currentLines.map((l) => l.routeFk)).not.toContain(7)
  })

  it('drops it from the undo stack, checked at every step back', () => {
    const editor = drawTwo()

    editor.removeRouteEverywhere(7)

    // Every snapshot, not just the oldest: the route is only in the recent ones. Bounded, so a
    // history bug fails the test instead of hanging the suite.
    for (let step = 0; editor.canUndo && step < 10; step++) {
      editor.undo()
      expect(editor.currentLines.map((l) => l.routeFk)).not.toContain(7)
    }
    expect(editor.canUndo).toBe(false)
  })

  it('drops it from the redo stack', () => {
    const editor = drawTwo()
    editor.undo()

    editor.removeRouteEverywhere(7)
    editor.redo()

    expect(editor.currentLines.map((l) => l.routeFk)).not.toContain(7)
  })

  it('drops it from an in-flight gesture, without losing that gesture’s undo step', () => {
    const editor = drawTwo()
    editor.pointType = 'middle'
    editor.place(0.5, 0.5) // route 42 now has two points, which is what the gesture must revert to
    const pointId = pointOf(editor, 42).id

    editor.beginStroke()
    editor.removeRouteEverywhere(7)
    editor.dragPoint(pointId, 0.45, 0.85)
    editor.endStroke()
    editor.undo()

    expect(editor.currentLines.map((l) => l.routeFk)).not.toContain(7)
    expect(editor.currentLine?.points).toHaveLength(2)
    expect(pointOf(editor, 42)).toMatchObject({ x: 0.4, y: 0.8 })
  })

  it('clears the selection when the selected route is the one deleted', () => {
    const editor = drawTwo()
    editor.selectRoute(7)

    editor.removeRouteEverywhere(7)

    expect(editor.selectedRouteFk).toBeUndefined()
  })
})

/**
 * What a save sends per route. `#committedFor` reads live, so a `was` taken at Save would match
 * its own source every time and protect nothing, invisibly. Only moving the committed set
 * underneath a dirty editor tells the two apart.
 */
describe('TopoEditor changes', () => {
  /** A drawn line as synced: its points and the stored text they came from. */
  const line = (routeFk: number, path = `M0.1,0.9 L0.2,0.${routeFk} Z`): EditLine => ({
    path,
    points: convertPathToPoints(path).map((point, index) => ({ ...point, id: `${routeFk}-${index}` })),
    routeFk,
    topType: 'top',
  })

  it('is not dirty for a topo that was never edited, so the page never saves it', () => {
    // `changesFor` has no capture here and reads every drawn line as new: only `isDirty` gates a save.
    const { editor } = setup([line(1)])

    expect(editor.isDirty(1)).toBe(false)
    expect(editor.hasDoc(1)).toBe(false)
  })

  it('reports the line stored at the first edit as was, and the line drawn now as line', () => {
    const { editor } = setup([line(1), line(2)])

    editor.movePointBy('1-0', 0.01, 0)

    expect(editor.changesFor(1)).toEqual([
      {
        line: { path: 'M0.11,0.9 L0.2,0.1 Z', topType: 'top' },
        routeFk: 1,
        was: { path: 'M0.1,0.9 L0.2,0.1 Z', topType: 'top' },
      },
    ])
  })

  it('never lists a route the doc did not touch', () => {
    const { editor } = setup([line(1), line(2, NON_CANONICAL_PATH), line(3)])

    editor.movePointBy('1-0', 0.01, 0)

    expect(editor.changesFor(1).map((change) => change.routeFk)).toEqual([1])
  })

  it('reports a stored path as synced, never its re-serialised points', () => {
    const { editor } = setup([line(1), line(2, NON_CANONICAL_PATH)])

    editor.movePointBy('2-0', 0.01, 0)

    expect(editor.changesFor(1)[0].was?.path).toBe(NON_CANONICAL_PATH)
  })

  it('does NOT follow the committed set once the topo is dirty', () => {
    // Somebody else's line syncs in while this editor holds unsaved work. `lines()` is already
    // frozen to the local doc; `was` has to be too, or Save claims to replace what arrived.
    const { editor, store } = setup([line(1), line(2)])

    editor.movePointBy('1-0', 0.01, 0)
    store[1] = [line(1, 'M0.9,0.9 L0.9,0.1 Z'), line(2), line(4)]

    expect(editor.changesFor(1)[0].was).toEqual({ path: 'M0.1,0.9 L0.2,0.1 Z', topType: 'top' })
  })

  it('reports null as was for a route whose empty line was never stored', () => {
    const { editor } = setup([line(1), { points: [], routeFk: 2, topType: 'top' }])

    editor.selectedRouteFk = 2
    editor.pointType = 'start'
    editor.place(0.6, 0.9)

    expect(editor.changesFor(1)).toEqual([{ line: { path: 'M0.6,0.9', topType: 'top' }, routeFk: 2, was: null }])
  })

  it('reports nothing once saved, and a second edit’s was is the text the first save sent', () => {
    const { editor } = setup([line(1)])

    editor.movePointBy('1-0', 0.01, 0)
    editor.markSaved(1)
    expect(editor.changesFor(1)).toEqual([])

    editor.movePointBy('1-0', 0.01, 0)

    expect(editor.changesFor(1)).toEqual([
      {
        line: { path: 'M0.12,0.9 L0.2,0.1 Z', topType: 'top' },
        routeFk: 1,
        was: { path: 'M0.11,0.9 L0.2,0.1 Z', topType: 'top' },
      },
    ])
  })

  it('after a refused save, rebases on the lines now on the device, keeping only the routes it touched', () => {
    // A redrew route 1; meanwhile B redrew route 2 and drew route 3.
    const { editor, store } = setup([line(1), line(2)])

    editor.movePointBy('1-0', 0.01, 0)
    const mine = editor.savedLinesFor(1)[0]
    store[1] = [line(1), line(2, NON_CANONICAL_PATH), line(3)]
    editor.rebase(1)

    expect(editor.savedLinesFor(1).map((saved) => saved.routeFk)).toEqual([1, 2, 3])
    expect(editor.savedLinesFor(1)[0]).toEqual(mine)
    expect(editor.changesFor(1)).toEqual([
      {
        line: { path: 'M0.11,0.9 L0.2,0.1 Z', topType: 'top' },
        routeFk: 1,
        was: { path: 'M0.1,0.9 L0.2,0.1 Z', topType: 'top' },
      },
    ])
  })

  it('keeps a line drawn meanwhile when a change is undone or redone after a refused save', () => {
    const { editor, store } = setup([line(1)])
    editor.movePointBy('1-0', 0.01, 0)
    editor.beginStroke()
    editor.movePointBy('1-0', 0.01, 0)
    editor.endStroke()
    editor.undo()
    store[1] = [line(1), line(2)]
    editor.rebase(1)

    editor.redo()
    expect(editor.touchedFor(1)).toEqual([1])
    while (editor.canUndo) {
      editor.undo()
      expect(editor.touchedFor(1)).not.toContain(2)
      expect(editor.savedLinesFor(1).map((saved) => saved.routeFk)).toEqual([1, 2])
    }
  })

  it('gives their line, not the one before it, when my redraw is undone after a refused save', () => {
    const { editor, store } = setup([line(1)])
    editor.movePointBy('1-0', 0.01, 0)
    editor.markSaved(1)
    editor.removeLine(1)
    store[1] = [line(1, 'M0.9,0.9 L0.9,0.1 Z')]
    editor.rebase(1)

    editor.undo()

    expect(editor.changesFor(1)).toEqual([])
    expect(editor.isDirty(1)).toBe(false)
    expect(editor.savedLinesFor(1)[0].path).toBe('M0.9,0.9 L0.9,0.1 Z')
  })

  it('leaves a deleted route out of the save, and brings its redrawn line back for good when it is restored', () => {
    const { editor, store } = setup([line(1), line(2)])
    editor.beginStroke()
    editor.movePointBy('2-0', 0.01, 0)
    editor.endStroke()
    editor.beginStroke()
    editor.movePointBy('1-0', 0.01, 0)
    editor.endStroke()
    const before = editor.changesFor(1)

    editor.removeRouteEverywhere(2)
    store[1] = [line(1)]
    expect(editor.touchedFor(1)).toEqual([1])

    editor.restoreRouteEverywhere(2)
    store[1] = [line(1), line(2)]
    expect(editor.changesFor(1)).toEqual(before)
    editor.undo()
    editor.undo()
    expect(editor.changesFor(1)).toEqual(before.filter((change) => change.routeFk === 2))
  })

  describe('between a route’s deletion and its undo', () => {
    /** Line 1 moved twice, the second time undone, then line 2's route deleted on the device too. */
    function deleted(redraw = false) {
      const made = setup([line(1), line(2)])
      const { editor, store } = made
      const move = (pointId: string) => {
        editor.beginStroke()
        editor.movePointBy(pointId, 0.01, 0)
        editor.endStroke()
      }
      if (redraw) move('2-0')
      move('1-0')
      move('1-0')
      editor.undo()
      editor.removeRouteEverywhere(2)
      store[1] = [line(1)]
      const restore = () => {
        editor.restoreRouteEverywhere(2)
        store[1] = [...store[1], line(2)]
      }
      return { ...made, restore }
    }

    /** Line 2 is drawn and in no save, now and after every undo and redo. */
    function expectKept(editor: TopoEditor) {
      const check = () => {
        expect(editor.savedLinesFor(1).map((saved) => saved.routeFk)).toContain(2)
        expect(editor.touchedFor(1)).not.toContain(2)
      }
      check()
      for (; editor.canUndo; check()) editor.undo()
      for (; editor.canRedo; check()) editor.redo()
    }

    it('keeps the line through an undo and a redo', () => {
      for (const step of ['undo', 'redo'] as const) {
        const { editor, restore } = deleted()
        editor[step]()
        restore()
        expectKept(editor)
      }
    })

    it('keeps the line through an edit and a save, and counts as synced once the device has both', () => {
      const { editor, restore, store } = deleted()
      editor.movePointBy('1-0', 0.01, 0)
      editor.markSaved(1)
      const [{ path }] = editor.savedLinesFor(1)
      restore()
      expect(editor.isDirty(1)).toBe(false)
      store[1] = [line(1, path), line(2)]
      expect(editor.syncedWithCommitted(1)).toBe(true)
      expectKept(editor)
    })

    it('keeps the line through a refused save', () => {
      const { editor, restore, store } = deleted()
      store[1] = [line(1, 'M0.9,0.9 L0.9,0.1 Z'), line(3)]
      editor.rebase(1)
      restore()
      expectKept(editor)
    })

    it('keeps its unsaved change when the device catches up with a save from before', () => {
      const { editor, restore, store } = deleted(true)
      editor.markSaved(1)
      const [{ path }] = editor.savedLinesFor(1)
      restore()
      store[1] = [line(1, path), line(2)]

      expect(editor.syncedWithCommitted(1)).toBe(false)
      expect(editor.isDirty(1)).toBe(true)
      expect(editor.touchedFor(1)).toEqual([2])
    })

    it('gives the line of the last deletion when the route was deleted twice', () => {
      const { editor } = deleted()
      editor.addLine(2)
      editor.pointType = 'start'
      editor.place(0.6, 0.9)
      const drawn = editor.savedLinesFor(1)
      editor.removeRouteEverywhere(2)

      editor.restoreRouteEverywhere(2)

      expect(editor.savedLinesFor(1)).toEqual(drawn)
    })

    it('leaves a line drawn for the route since then alone, whether or not it had one before', () => {
      for (const before of [[line(1), line(2)], [line(1)]]) {
        const { editor } = setup(before)
        editor.movePointBy('1-0', 0.01, 0)
        editor.removeRouteEverywhere(2)
        editor.addLine(2)
        editor.pointType = 'start'
        editor.place(0.6, 0.9)
        const drawn = editor.savedLinesFor(1)

        editor.restoreRouteEverywhere(2)

        expect(editor.savedLinesFor(1)).toEqual(drawn)
      }
    })

    it('names the line it was drawn over, so a save over someone else’s redraw is refused', () => {
      const { editor, store } = deleted()
      store[1] = [line(1), line(2, NON_CANONICAL_PATH)]
      editor.restoreRouteEverywhere(2)

      editor.movePointBy('2-0', 0.01, 0)

      expect(editor.changesFor(1).find((change) => change.routeFk === 2)?.was?.path).toBe(line(2).path)
    })

    it('leaves a line added but not drawn yet alone', () => {
      const { editor } = setup([line(1)])
      editor.movePointBy('1-0', 0.01, 0)
      editor.removeRouteEverywhere(2)
      editor.addLine(2)

      editor.restoreRouteEverywhere(2)

      expect(editor.currentLine).toMatchObject({ points: [], routeFk: 2 })
    })

    it('gives the stored line once the drawing has ended', () => {
      const { editor, restore } = deleted(true)
      editor.forget(1)
      restore()
      editor.movePointBy('1-0', 0.01, 0)

      expect(editor.touchedFor(1)).toEqual([1])
      expectKept(editor)
    })
  })

  it('keeps a deleted route out of the step of a gesture that began before the first edit', () => {
    const { editor, store } = setup([line(1), line(2)])
    editor.beginStroke()
    editor.removeRouteEverywhere(2)
    store[1] = [line(1)]
    editor.movePointBy('1-0', 0.01, 0)

    editor.undo()

    expect(editor.changesFor(1)).toEqual([])
  })

  it('counts as synced when a route is deleted after the save', () => {
    const { editor, store } = setup([line(1), line(2)])
    editor.movePointBy('1-0', 0.01, 0)
    editor.markSaved(1)
    const [{ path }] = editor.savedLinesFor(1)

    editor.removeRouteEverywhere(2)
    store[1] = [line(1, path)]

    expect(editor.syncedWithCommitted(1)).toBe(true)
  })

  it('keeps a line added but not drawn yet through a refused save, in the steps too', () => {
    const { editor, store } = setup([line(1)])
    editor.addLine(4)
    editor.pointType = 'start'
    editor.place(0.6, 0.9)
    store[1] = [line(1), line(2)]
    editor.rebase(1)

    editor.undo()

    expect(editor.currentLine).toMatchObject({ points: [], routeFk: 4 })
  })

  it('names as touched only the lines it redrew or erased, never an untouched non-canonical one', () => {
    const { editor } = setup([line(1), line(2, NON_CANONICAL_PATH), line(3)])

    editor.movePointBy('1-0', 0.01, 0)
    editor.removeLine(3)

    expect(editor.touchedFor(1)).toEqual([1, 3])
  })

  it('sends each touched line’s stored text from the first edit, null as line for an erased one and null as was for a new one', () => {
    const { editor, store } = setup([line(1, NON_CANONICAL_PATH), line(2), line(3)])

    editor.movePointBy('1-0', 0.01, 0)
    editor.removeLine(3)
    editor.addLine(4)
    editor.pointType = 'start'
    editor.place(0.6, 0.9)
    store[1] = [line(1, 'M0.9,0.9 L0.9,0.1 Z'), line(2), line(3)]

    const changes = editor.changesFor(1)
    expect(changes.map((change) => [change.routeFk, change.was?.path ?? null, change.line == null])).toEqual([
      [1, NON_CANONICAL_PATH, false],
      [3, 'M0.1,0.9 L0.2,0.3 Z', true],
      [4, null, false],
    ])
  })

  it('names a newly drawn line as touched, and nothing once saved', () => {
    const { editor } = setup([line(1)])

    editor.addLine(4)
    editor.pointType = 'start'
    editor.place(0.6, 0.9)
    expect(editor.touchedFor(1)).toEqual([4])

    editor.markSaved(1)
    expect(editor.touchedFor(1)).toEqual([])
  })

  it('restores two refused saves over the device lines: each one’s changes, the later one winning, null erasing', () => {
    // Device now: 1, 2 and 3 as another member left them. Refused: redraw 1 and erase 2, then redraw 1 again and draw 4.
    const { editor } = setup([line(1), line(2, 'M0.3,0.9 L0.3,0.2 Z'), line(3)])
    const first = {
      changes: [
        { line: { path: 'M0.1,0.9 L0.5,0.5 Z', topType: 'top' as const }, routeFk: 1 },
        { line: null, routeFk: 2 },
      ],
    }
    const second = {
      changes: [
        { line: { path: 'M0.1,0.9 L0.6,0.6 Z', topType: 'top' as const }, routeFk: 1 },
        { line: { path: 'M0.7,0.9 L0.7,0.1 Z', topType: 'topout' as const }, routeFk: 4 },
      ],
    }

    editor.restore(1, [first, second])

    // Route 3, in no save's changes, keeps the device's line; route 2 is gone.
    expect(editor.savedLinesFor(1)).toEqual([
      { path: 'M0.1,0.9 L0.6,0.6 Z', routeFk: 1, topType: 'top' },
      { path: 'M0.1,0.9 L0.2,0.3 Z', routeFk: 3, topType: 'top' },
      { path: 'M0.7,0.9 L0.7,0.1 Z', routeFk: 4, topType: 'topout' },
    ])
    // The capture stays the device's, so was is what is there now.
    expect(editor.changesFor(1)).toEqual([
      {
        line: { path: 'M0.1,0.9 L0.6,0.6 Z', topType: 'top' },
        routeFk: 1,
        was: { path: 'M0.1,0.9 L0.2,0.1 Z', topType: 'top' },
      },
      { line: null, routeFk: 2, was: { path: 'M0.3,0.9 L0.3,0.2 Z', topType: 'top' } },
      { line: { path: 'M0.7,0.9 L0.7,0.1 Z', topType: 'topout' }, routeFk: 4, was: null },
    ])
    editor.undo()
    expect(editor.isDirty(1)).toBe(false)
  })

  it('refuses to open a working doc while the committed set is not knowable', () => {
    // `undefined` is "cannot say yet", not "no lines". A capture taken then is frozen for the
    // session, so every Save would report against nothing.
    const committed: EditLine[] | undefined = undefined
    const editor = editorOver(() => committed)
    editor.topoId = 1

    editor.addLine(3)

    expect(editor.hasDoc(1)).toBe(false)
    expect(editor.changesFor(1)).toEqual([])
    expect(editor.isDirty(1)).toBe(false)
  })

  it('covers the entry points that never touch the editor stage', () => {
    // Why the gate is in `#apply`, not the markup: `keydown.ts` calls `movePointBy` from a
    // top-level `<svelte:window>`, and the route card reaches `#apply` too.
    const committed: EditLine[] | undefined = undefined
    const editor = editorOver(() => committed)
    editor.topoId = 1

    editor.movePointBy('any-point', 0.01, 0)
    editor.setTopType('topout')
    editor.removeLine(1)

    expect(editor.hasDoc(1)).toBe(false)
    expect(editor.changesFor(1)).toEqual([])
  })

  it('opens and captures normally once the committed set becomes knowable', () => {
    // A holder rather than a reassigned `let`, which `prefer-const` misreads through the closure.
    const source: { lines: EditLine[] | undefined } = { lines: undefined }
    const editor = editorOver(() => source.lines)
    editor.topoId = 1

    editor.addLine(3)
    source.lines = [line(1), line(2)]
    editor.movePointBy('1-0', 0.01, 0)

    expect(editor.hasDoc(1)).toBe(true)
    expect(editor.changesFor(1)[0].was).toEqual({ path: 'M0.1,0.9 L0.2,0.1 Z', topType: 'top' })
  })

  it('drops the doc, and with it the dirt, when the working doc is discarded', () => {
    const { editor } = setup([line(1)])

    editor.movePointBy('1-0', 0.01, 0)
    editor.forget(1)

    expect(editor.hasDoc(1)).toBe(false)
    expect(editor.isDirty(1)).toBe(false)
  })
})

describe('TopoEditor history and whole-line edits', () => {
  /** A line with one start point placed, so an edit exists to undo. */
  function drawn() {
    const { editor } = setup()
    editor.addLine(42)
    editor.pointType = 'start'
    editor.place(0.4, 0.8)
    return editor
  }

  it('reports what it can undo and redo as the stacks move', () => {
    const { editor } = setup()
    expect(editor.canUndo).toBe(false)
    expect(editor.canRedo).toBe(false)

    editor.addLine(42)
    editor.pointType = 'start'
    editor.place(0.4, 0.8)
    expect(editor.canUndo).toBe(true)
    expect(editor.canRedo).toBe(false)

    editor.undo()
    expect(editor.canRedo).toBe(true)

    editor.redo()
    expect(editor.canRedo).toBe(false)
    expect(editor.canUndo).toBe(true)
  })

  it('has nothing to undo or redo without a topo open', () => {
    const { editor } = setup()
    editor.topoId = undefined

    expect(editor.canUndo).toBe(false)
    expect(editor.canRedo).toBe(false)
    // Both are no-ops rather than throws: the HUD buttons exist before a photo is chosen.
    expect(() => {
      editor.undo()
      editor.redo()
    }).not.toThrow()
  })

  it('leaves the document alone when the stack it would pop is empty', () => {
    const editor = drawn()
    const before = editor.savedLinesFor(1)

    editor.redo() // nothing was undone, so nothing to redo
    expect(editor.savedLinesFor(1)).toEqual(before)

    // Counted rather than assumed: the stack is deeper than the placements, so undoing a fixed
    // number of times never reaches the empty case the guard exists for.
    let undone = 0
    while (editor.canUndo) {
      editor.undo()
      undone++
    }

    editor.undo() // past is empty: this must add nothing to redo
    let redone = 0
    while (editor.canRedo) {
      editor.redo()
      redone++
    }

    expect(redone).toBe(undone)
    expect(editor.savedLinesFor(1)).toEqual(before)
  })

  it('redoes the steps in the order they were undone, not in reverse', () => {
    const editor = threePoints(0.3)
    expect(editor.currentLine?.points).toHaveLength(3)

    editor.undo()
    editor.undo()
    expect(editor.currentLine?.points).toHaveLength(1)

    editor.redo()
    expect(editor.currentLine?.points).toHaveLength(2)
    editor.redo()
    expect(editor.currentLine?.points).toHaveLength(3)
    expect(editor.canRedo).toBe(false)
  })

  it('removes a line and clears the selection it was holding', () => {
    const { editor } = setup()
    editor.addLine(42)
    editor.pointType = 'start'
    editor.place(0.4, 0.8)
    editor.addLine(43)
    editor.selectRoute(42)

    editor.removeLine(42)

    expect(editor.savedLinesFor(1).map((saved) => saved.routeFk)).not.toContain(42)
    expect(editor.selectedRouteFk).toBeUndefined()
  })

  it('keeps a selection pointed at a different route when a line is removed', () => {
    const { editor } = setup()
    editor.addLine(42)
    editor.addLine(43)
    editor.selectRoute(43)

    editor.removeLine(42)

    expect(editor.selectedRouteFk).toBe(43)
  })

  it('undoes a line removal, which is why it records a step', () => {
    const { editor } = setup()
    editor.addLine(42)
    editor.pointType = 'start'
    editor.place(0.4, 0.8)

    editor.removeLine(42)
    expect(editor.currentLines).toHaveLength(0)

    editor.undo()
    expect(editor.currentLines.map((l) => l.routeFk)).toEqual([42])
  })

  it('sets the top type on the selected line and nothing else', () => {
    const { editor } = setup()
    editor.addLine(42)
    editor.pointType = 'start'
    editor.place(0.4, 0.8)
    editor.pointType = 'top'
    editor.place(0.4, 0.2)
    // The other line needs a point of its own: `savedLinesFor` drops an empty one, so without it
    // "nothing else" is unassertable and setting the type on every line reads as a pass.
    editor.addLine(43)
    editor.pointType = 'start'
    editor.place(0.7, 0.8)
    editor.selectRoute(42)

    editor.setTopType('topout')

    const saved = editor.savedLinesFor(1)
    expect(saved.find((line) => line.routeFk === 42)?.topType).toBe('topout')
    expect(saved.find((line) => line.routeFk === 43)?.topType).toBe('top')
  })

  it('discards every topo at once, history included', () => {
    const { editor } = setup()
    editor.addLine(42)
    editor.pointType = 'start'
    editor.place(0.4, 0.8)
    editor.topoId = 2
    editor.addLine(43)

    editor.discardAll()

    expect(editor.hasDoc(1)).toBe(false)
    expect(editor.hasDoc(2)).toBe(false)
    editor.topoId = 1
    expect(editor.canUndo).toBe(false)
    expect(editor.dirtyTopoIds).toEqual([])
  })
})

describe('TopoEditor point placement and dragging', () => {
  it('adds a line once per route, however often the route is armed', () => {
    const { editor } = setup()
    editor.addLine(42)
    editor.pointType = 'start'
    editor.place(0.4, 0.8)

    editor.addLine(42) // same route again: must not wipe the line by re-adding it

    expect(editor.currentLines.filter((l) => l.routeFk === 42)).toHaveLength(1)
    expect(editor.currentLine?.points).toHaveLength(1)
  })

  it('places nothing without a point type armed, or without a route selected', () => {
    const { editor } = setup()
    editor.addLine(42)

    editor.place(0.4, 0.8) // pointType never set
    expect(editor.currentLine?.points ?? []).toHaveLength(0)

    // Armed with no route selected. The point going nowhere shows nothing (the inner `find` misses
    // either way); the undo step `#apply` records first is what the route half prevents.
    const { editor: armed } = setup()
    armed.pointType = 'start'
    armed.place(0.4, 0.8)

    expect(armed.currentLines.flatMap((line) => line.points)).toHaveLength(0)
    expect(armed.canUndo).toBe(false)
  })

  it('keeps a middle below the top, so the path stays start-to-top', () => {
    // `insertByType`'s invariant. A middle placed after the top must land before it, or the
    // rendered path doubles back on itself.
    const { editor } = setup()
    editor.addLine(42)
    editor.pointType = 'start'
    editor.place(0.5, 0.9)
    editor.pointType = 'top'
    editor.place(0.5, 0.1)
    editor.pointType = 'middle'
    editor.place(0.5, 0.5)

    expect(editor.currentLine!.points.map((point) => point.type)).toEqual(['start', 'middle', 'top'])
  })

  it('drags a whole line on both axes and clamps it inside the photo', () => {
    const { editor } = setup()
    editor.addLine(42)
    editor.pointType = 'start'
    editor.place(0.5, 0.5)
    editor.pointType = 'top'
    editor.place(0.6, 0.4)

    editor.beginStroke()
    editor.dragLine(42, 0.1, -0.2)

    // Both axes asserted: a mutant dropping either one moves the line on the other and passes.
    const [head, tail] = editor.currentLine!.points
    expect(head.x).toBeCloseTo(0.6)
    expect(head.y).toBeCloseTo(0.3)
    expect(tail.x).toBeCloseTo(0.7)
    expect(tail.y).toBeCloseTo(0.2)

    // Past each edge in turn: both bounds clamp, on both axes.
    editor.dragLine(42, 5, -5)
    expect(editor.currentLine!.points).toMatchObject([
      { x: 1, y: 0 },
      { x: 1, y: 0 },
    ])

    editor.dragLine(42, -5, 5)
    expect(editor.currentLine!.points).toMatchObject([
      { x: 0, y: 1 },
      { x: 0, y: 1 },
    ])
  })

  // Pins the behaviour, not the early return: with a zero axis the distance is already Infinity or
  // NaN, so deleting that guard changes no output.
  it('offers no snap target when either axis of the tolerance is zero', () => {
    const { editor } = setup()
    editor.addLine(1)
    editor.pointType = 'start'
    editor.place(0.5, 0.5)

    editor.snapTolerance = { x: 0, y: 0.02 }
    expect(editor.snapTargetAt(0.502, 0.502)).toBeUndefined()

    editor.snapTolerance = { x: 0.02, y: 0 }
    expect(editor.snapTargetAt(0.502, 0.502)).toBeUndefined()

    editor.snapTolerance = { x: 0.02, y: 0.02 }
    expect(editor.snapTargetAt(0.502, 0.502)).toBeDefined()
  })

  it('clears the selection only when the deleted point was the selected one', () => {
    const { editor } = setup()
    editor.addLine(42)
    editor.pointType = 'start'
    editor.place(0.4, 0.8)
    editor.place(0.6, 0.8)
    const [first, second] = editor.currentLine!.points

    editor.selectPoint(second.id)
    editor.deletePoint(first.id)

    expect(editor.selectedPointId).toBe(second.id)
    expect(editor.currentLine!.points).toHaveLength(1)
  })
})

/** A line on topo 1 with the given points placed in order, as the editor would place them. */
function lineOf(...points: [type: 'middle' | 'start' | 'top', x: number, y: number][]) {
  const { editor, store } = setup()
  editor.addLine(42)
  for (const [type, x, y] of points) {
    editor.pointType = type
    editor.place(x, y)
  }
  return { editor, store }
}

const pathOn = (editor: TopoEditor) => editor.savedLinesFor(1)[0]?.path ?? ''

/** Routes 42 and 43 sharing one hold at (0.3, 0.9): 43 was drawn onto 42's start by the snap. */
function sharedHold() {
  const { editor } = setup()
  editor.addLine(42)
  editor.pointType = 'start'
  editor.place(0.3, 0.9)
  editor.addLine(43)
  editor.selectRoute(43)
  editor.pointType = 'start'
  editor.place(0.301, 0.901)
  return { editor }
}

const pathsOn = (editor: TopoEditor) => editor.savedLinesFor(1).map((line) => line.path)

describe('a point landed on its own neighbour', () => {
  /**
   * The snap exists to share a hold BETWEEN lines and nothing scoped it to other lines, so placing
   * or dragging a point within its radius of the one beside it wrote two points at one coordinate.
   * That is a zero-length segment, which gives the renderer's spline a direction of nothing. It is
   * how topo_route 2163 came to store its top three times, drawn in v2 after the cutover.
   */
  const pathOf = (editor: TopoEditor) => editor.savedLinesFor(1)[0]?.path ?? ''

  /** A start and two waypoints, with the last waypoint dragged to (x, y). */
  const dragLastTo = (x: number, y: number) => {
    const { editor } = lineOf(['start', 0.2, 0.9], ['middle', 0.5, 0.5], ['middle', 0.8, 0.3])
    const points = editor.currentLines[0].points
    editor.beginStroke()
    editor.dragPoint(points[points.length - 1].id, x, y)
    return editor
  }

  it('does not SNAP a dragged waypoint onto the one beside it', () => {
    // Dropped just inside the snap radius of its own neighbour. Without the exclusion it would be
    // pulled exactly onto it; with it, the point stays where the finger left it.
    expect(pathOf(dragLastTo(0.501, 0.501))).toBe('M0.2,0.9 L0.5,0.5 L0.501,0.501')
  })

  it('drops a waypoint dragged EXACTLY onto its neighbour, at save', () => {
    // Landing precisely on it is not a snap, so no exclusion can prevent it. The save-time backstop
    // is what keeps a zero-length segment out of the stored path.
    expect(pathOf(dragLastTo(0.5, 0.5))).toBe('M0.2,0.9 L0.5,0.5')
  })

  it('keeps the TOP when a waypoint is dragged onto it', () => {
    // 2163's shape. The run must not silently demote the top to a waypoint.
    const { editor } = lineOf(['start', 0.2, 0.9], ['middle', 0.5, 0.5], ['top', 0.6, 0.2])
    const middle = editor.currentLines[0].points.find((point) => point.type === 'middle')!
    editor.beginStroke()
    editor.dragPoint(middle.id, 0.6, 0.2)
    expect(pathOf(editor)).toBe('M0.2,0.9 L0.6,0.2 Z')
  })

  it('does not SNAP a dragged waypoint onto a NON-ADJACENT point of its own line', () => {
    // The exclusion covers the whole line, not just the two neighbours: a line never puts two
    // points on one hold, and a revisit is no more drawable than a collapse.
    const { editor } = lineOf(['start', 0.2, 0.9], ['middle', 0.5, 0.5], ['middle', 0.8, 0.3])
    const points = editor.currentLines[0].points
    editor.beginStroke()
    editor.dragPoint(points[points.length - 1].id, 0.201, 0.901)
    expect(pathOf(editor)).toBe('M0.2,0.9 L0.5,0.5 L0.201,0.901')
  })

  it('still SNAPS a dragged point onto a hold of ANOTHER line', () => {
    // The exclusion covers the dragged point's OWN line only, so other lines stay candidates.
    // Released short of route 42's hold, so only a snap can close the gap.
    const { editor } = setup()
    editor.addLine(42)
    editor.pointType = 'start'
    editor.place(0.3, 0.9)
    editor.addLine(43)
    editor.selectRoute(43)
    editor.pointType = 'start'
    editor.place(0.7, 0.7)
    const own = editor.currentLine!.points[0]

    editor.beginStroke()
    editor.dragPoint(own.id, 0.301, 0.901)

    expect(pathsOn(editor)).toEqual(['M0.3,0.9', 'M0.3,0.9'])
  })

  it('still shares a hold with a DIFFERENT line', () => {
    // The behaviour the snap is for must survive the exclusion.
    expect(pathsOn(sharedHold().editor)).toEqual(['M0.3,0.9', 'M0.3,0.9'])
  })
})

describe('what the stage previews is what gets placed', () => {
  /**
   * The stage used to preview with a bare `snapTargetAt` and then commit those coordinates, so the
   * point was already sitting on its neighbour by the time `place` applied its own exclusion. The
   * exclusion looked right in a unit test and was a no-op through the UI. One intent now answers
   * both the preview and the commit.
   */
  it('previews a select, not a place, over a point of the line being drawn', () => {
    const { editor } = lineOf(['start', 0.5, 0.9], ['middle', 0.5, 0.5])
    const middle = editor.currentLine!.points[1]
    editor.pointType = 'middle'

    expect(editor.placementIntentAt(0.501, 0.501)).toEqual({ kind: 'select', point: middle })
  })

  it('still previews a snap onto a hold of ANOTHER line', () => {
    const { editor } = setup()
    editor.addLine(42)
    editor.pointType = 'start'
    editor.place(0.3, 0.9)
    editor.addLine(43)
    editor.selectRoute(43)
    editor.pointType = 'start'

    expect(editor.placementIntentAt(0.301, 0.901)).toMatchObject({
      kind: 'place',
      snapped: { x: 0.3, y: 0.9 },
      x: 0.3,
      y: 0.9,
    })
  })

  it('previews a plain place well clear of every line', () => {
    const { editor } = lineOf(['start', 0.3, 0.9])
    editor.pointType = 'middle'

    expect(editor.placementIntentAt(0.7, 0.2)).toEqual({ kind: 'place', snapped: undefined, x: 0.7, y: 0.2 })
  })

  it('offers no preview when nothing is armed', () => {
    const { editor } = lineOf(['start', 0.3, 0.9])
    editor.pointType = undefined

    expect(editor.placementIntentAt(0.301, 0.901)).toBeUndefined()
  })
})

describe('pressing a point of the line being drawn', () => {
  /**
   * Armed, a press on a point of your own line means "select that one", not "put a second point on
   * the same hold". Pressing a point of ANOTHER line still places, which is how two routes are
   * recorded as sharing a hold.
   */
  it('selects the point instead of placing a second one on the hold', () => {
    const { editor } = lineOf(['start', 0.5, 0.9], ['middle', 0.5, 0.5])
    const middle = editor.currentLine!.points[1]

    editor.pointType = 'middle'
    editor.place(0.501, 0.501)

    expect(pathOn(editor)).toBe('M0.5,0.9 L0.5,0.5')
    expect(editor.selectedPointId).toBe(middle.id)
  })

  it('disarms, so the next press is not another placement', () => {
    const { editor } = lineOf(['start', 0.5, 0.9], ['middle', 0.5, 0.5])

    editor.pointType = 'middle'
    editor.place(0.501, 0.501)

    expect(editor.pointType).toBeUndefined()
  })

  it('selects the top rather than replacing it with a top of its own', () => {
    // `insertByType` OVERWRITES an existing top, so without the select this pressed the top and
    // silently rewrote it a fraction away.
    const { editor } = lineOf(['start', 0.2, 0.9], ['middle', 0.5, 0.5], ['top', 0.6, 0.2])
    const top = editor.currentLine!.points[2]

    editor.pointType = 'top'
    editor.place(0.605, 0.205)

    expect(pathOn(editor)).toBe('M0.2,0.9 L0.5,0.5 L0.6,0.2 Z')
    expect(editor.selectedPointId).toBe(top.id)
  })

  it('selects a point that is NOT where the new one would have been inserted', () => {
    // A waypoint inserts before the top, so the start is nowhere near its insertion point. The old
    // exclusion was keyed on the insertion index and let this one through as an exact duplicate.
    const { editor } = lineOf(['start', 0.2, 0.9], ['middle', 0.5, 0.5], ['top', 0.6, 0.2])
    const start = editor.currentLine!.points[0]

    editor.pointType = 'middle'
    editor.place(0.201, 0.901)

    expect(pathOn(editor)).toBe('M0.2,0.9 L0.5,0.5 L0.6,0.2 Z')
    expect(editor.selectedPointId).toBe(start.id)
  })

  it('still places on a hold of another line, clear of its own points', () => {
    const { editor } = sharedHold()

    expect(pathsOn(editor)).toEqual(['M0.3,0.9', 'M0.3,0.9'])
    expect(editor.selectedPointId).toBeUndefined()
  })

  it('selects its own point on a hold ALREADY shared with another line', () => {
    // Both lines have a point on the hold. Placing again would put a second point of MY line on it,
    // and the sharing it would record already exists.
    const { editor } = sharedHold()
    const own = editor.currentLine!.points[0]

    editor.pointType = 'middle'
    editor.place(0.302, 0.902)

    expect(pathsOn(editor)).toEqual(['M0.3,0.9', 'M0.3,0.9'])
    expect(editor.selectedPointId).toBe(own.id)
  })

  it('places normally clear of the line, so the rule costs no reachable position', () => {
    const { editor } = lineOf(['start', 0.2, 0.9], ['middle', 0.5, 0.5])

    editor.pointType = 'middle'
    editor.place(0.53, 0.53)

    expect(pathOn(editor)).toBe('M0.2,0.9 L0.5,0.5 L0.53,0.53')
  })

  it('records no undo step for a press that only selected', () => {
    const { editor } = lineOf(['start', 0.5, 0.9], ['middle', 0.5, 0.5])
    const before = editor.canUndo

    editor.pointType = 'middle'
    editor.place(0.501, 0.501)
    editor.undo()

    expect(before).toBe(true)
    expect(pathOn(editor)).toBe('M0.5,0.9')
  })
})

describe('collapsing a run keeps the line usable', () => {
  it('keeps the TOP when it is dragged onto the start hold', () => {
    // "First non-middle" kept the START here and dropped the top, so the path lost its Z while
    // topType still said topout.
    const { editor } = lineOf(['start', 0.3, 0.9], ['top', 0.6, 0.2])
    const top = editor.currentLines[0].points.find((point) => point.type === 'top')!
    editor.beginStroke()
    editor.dragPoint(top.id, 0.3, 0.9)
    expect(editor.savedLinesFor(1)[0].path).toBe('L0.3,0.9 Z')
  })
})

describe('after a save that collapsed a run', () => {
  it('reports itself synced with what the server stored', () => {
    // `markSaved` stamped the un-deduped doc while the server stored the deduped path, so
    // `syncedWithCommitted` was false forever and the edit page never dropped its local doc.
    const { editor, store } = lineOf(['start', 0.2, 0.9], ['middle', 0.5, 0.5], ['middle', 0.8, 0.3])
    const points = editor.currentLines[0].points
    editor.beginStroke()
    editor.dragPoint(points[points.length - 1].id, 0.5, 0.5)

    const saved = editor.savedLinesFor(1)
    editor.markSaved(1)
    // The Zero echo: committed is the DEDUPED shape, because that is what was sent.
    store[1] = [
      {
        points: [
          { id: 'a', type: 'start', x: 0.2, y: 0.9 },
          { id: 'b', type: 'middle', x: 0.5, y: 0.5 },
        ],
        routeFk: 42,
        topType: saved[0].topType,
      },
    ]
    expect({ dirty: editor.isDirty(1), synced: editor.syncedWithCommitted(1) }).toEqual({
      dirty: false,
      synced: true,
    })
  })
})

// A selection that outlived a photo switch armed a preview dot whose `place()` inserted nothing.
describe('switching photos', () => {
  const line = (routeFk: number): EditLine => ({ points: [], routeFk, topType: 'top' })

  it('drops a selected route that has no line on the new photo', () => {
    const store: Record<number, EditLine[]> = { 1: [line(42)], 2: [] }
    const editor = editorOver((id) => store[id] ?? [])
    editor.topoId = 1
    editor.selectRoute(42)
    editor.pointType = 'start'

    editor.topoId = 2

    expect(editor.selectedRouteFk).toBeUndefined()
    expect(editor.placementIntentAt(0.5, 0.5)).toBeUndefined()
  })

  it("offers no point once an undo removed the selected route's line, and keeps the redo", () => {
    const store: Record<number, EditLine[]> = { 1: [] }
    const editor = editorOver((id) => store[id] ?? [])
    editor.topoId = 1
    editor.addLine(42)
    editor.pointType = 'start'

    editor.undo()

    expect(editor.placementIntentAt(0.5, 0.5)).toBeUndefined()
    expect(editor.place(0.5, 0.5)).toBeUndefined()
    expect(editor.canRedo).toBe(true)
    // Disarmed too, so the stage pans and a background tap works again.
    expect(editor.selectedRouteFk).toBeUndefined()
    expect(editor.pointType).toBeUndefined()
  })

  it('keeps a route drawn on both photos selected', () => {
    const store: Record<number, EditLine[]> = { 1: [line(42)], 2: [line(42)] }
    const editor = editorOver((id) => store[id] ?? [])
    editor.topoId = 1
    editor.selectRoute(42)

    editor.topoId = 2

    expect(editor.selectedRouteFk).toBe(42)
  })
})

describe('the store', () => {
  const committed = [
    { points: convertPathToPoints('M0.1,0.9 L0.2,0.1 Z').map((point, i) => ({ ...point, id: `p${i}` })), routeFk: 1 },
  ].map((line): EditLine => ({ ...line, topType: 'top' }))

  it('carries everything: an editor made anew over it goes on, in the middle of a drag too', () => {
    const store = memoryStore()
    const anew = () => new TopoEditor(() => committed, store)

    anew().topoId = 1
    anew().beginStroke()
    anew().dragPoint('p0', 0.5, 0.5)
    anew().dragPoint('p0', 0.6, 0.6)
    anew().endStroke()
    expect(anew().lines(1)[0].points[0]).toMatchObject({ x: 0.6, y: 0.6 })

    anew().undo()
    expect(anew().lines(1)[0].points[0]).toMatchObject({ x: 0.1, y: 0.9 })
    expect(anew().canUndo).toBe(false)
    expect(anew().canRedo).toBe(true)
  })

  it('is left alone by a call that changes nothing', () => {
    const store = memoryStore()
    const editor = new TopoEditor(() => committed, store)
    editor.topoId = 1
    editor.selectRoute(1)
    store.set.mockClear()

    editor.topoId = 1
    editor.selectRoute(1)
    editor.selectPoint(undefined)
    editor.endStroke()
    editor.forget(1)
    editor.discard()
    editor.discardAll()

    expect(store.set).not.toHaveBeenCalled()
  })

  it('never has its lines changed in place: an undo gives back the very lines of before', () => {
    const store = memoryStore()
    const editor = new TopoEditor(() => committed, store)
    editor.topoId = 1
    editor.movePointBy('p0', 0.1, 0)
    const before = editor.lines(1)

    editor.beginStroke()
    editor.dragLine(1, 0.1, 0)
    editor.dragLine(1, 0.1, 0)
    editor.undo()

    expect(editor.lines(1)).toBe(before)
    expect(before[0].points[0].x).toBeCloseTo(0.2)
    expect(committed[0].points[0].x).toBe(0.1)
  })
})
