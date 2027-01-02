import type { TopType } from '#entities/guidebook/topo/schema'
import {
  cloneLines,
  drawn,
  insertByType,
  lineSignatures,
  lineWith,
  newPointId,
  pointIn,
  replaceLine,
  signature,
  storedPath,
  toEditLine,
  valueOf,
  type EditLine,
  type LineChange,
  type LineValue,
  type PointType,
  type SavedLine,
} from '#topo/editor/line'
import { nearestWithin, type Reach } from '#topo/editor/snap'
import type { TopoPoint } from '#topo/path'

/** Everything an open editor knows, by topo where it says so. One value, replaced as a whole. */
export interface EditorState {
  /** The lines at the first edit or the last save. Never recomputed: `committedFor` reads live, and would match itself. */
  readonly captured: ReadonlyMap<number, EditLine[]>
  /** The lines being drawn, from a topo's first edit on. */
  readonly docs: ReadonlyMap<number, EditLine[]>
  readonly future: ReadonlyMap<number, EditLine[][]>
  readonly past: ReadonlyMap<number, EditLine[][]>
  /** The lines before a gesture, until it changes one: a tap must neither be an undo step nor clear redo. */
  readonly pending: undefined | { lines: EditLine[]; topoId: number }
  readonly pointType: PointType | undefined
  /** The signature last saved: the synced lines lag behind a save, and would show it as unsaved until then. */
  readonly saved: ReadonlyMap<number, string>
  readonly selectedPointId: string | undefined
  readonly selectedRouteFk: number | undefined
  readonly snapTolerance: Reach
  readonly topoId: number | undefined
}

/** Where an app keeps the state, in its own reactive way. */
export interface EditorStore {
  get(): EditorState
  set(next: EditorState): void
}

/** What a release at a position would do while armed: place a point, or select one already there. */
export type PlacementIntent =
  { kind: 'place'; snapped: TopoPoint | undefined; x: number; y: number } | { kind: 'select'; point: TopoPoint }

export const EMPTY: EditorState = {
  captured: new Map(),
  docs: new Map(),
  future: new Map(),
  past: new Map(),
  pending: undefined,
  pointType: undefined,
  saved: new Map(),
  selectedPointId: undefined,
  selectedRouteFk: undefined,
  snapTolerance: { x: 0.022, y: 0.022 },
  topoId: undefined,
}

const having = <V>(map: ReadonlyMap<number, V>, key: number, value: V) => new Map(map).set(key, value)

const without = <V>(map: ReadonlyMap<number, V>, key: number) =>
  map.has(key) ? new Map([...map].filter(([id]) => id !== key)) : map

const mapped = <V>(map: ReadonlyMap<number, V>, change: (value: V) => V) =>
  new Map([...map].map(([id, value]) => [id, change(value)]))

/** Moves a point of a fresh copy, no further than the photo's edge. */
const moveBy = (point: TopoPoint, dx: number, dy: number) => {
  point.x = Math.min(1, Math.max(0, point.x + dx))
  point.y = Math.min(1, Math.max(0, point.y + dy))
}

/**
 * The topo editor's drawing session, for both apps. Its state lives in `store`, so it may be made anew over it at
 * any time. Lines there are never changed in place: undo entries share them.
 */
export class TopoEditor {
  get canRedo(): boolean {
    return this.topoId != null && (this.#state.future.get(this.topoId)?.length ?? 0) > 0
  }

  get canUndo(): boolean {
    return this.topoId != null && (this.#state.past.get(this.topoId)?.length ?? 0) > 0
  }

  get currentLine(): EditLine | undefined {
    return this.currentLines.find((line) => line.routeFk === this.selectedRouteFk)
  }

  get currentLines(): EditLine[] {
    return this.topoId == null ? [] : this.lines(this.topoId)
  }

  get dirty(): boolean {
    return this.dirtyTopoIds.length > 0
  }
  get dirtyTopoIds(): number[] {
    return [...this.#state.docs.keys()].filter((id) => this.isDirty(id))
  }
  get pointType(): PointType | undefined {
    return this.#state.pointType
  }
  set pointType(pointType: PointType | undefined) {
    this.#write({ pointType })
  }
  get selectedPoint(): TopoPoint | undefined {
    if (this.selectedPointId == null) return undefined
    return this.currentLine?.points.find((point) => point.id === this.selectedPointId)
  }
  /** The point handle the user tapped: its type + a delete action surface in the card. */
  get selectedPointId(): string | undefined {
    return this.#state.selectedPointId
  }
  set selectedPointId(selectedPointId: string | undefined) {
    this.#write({ selectedPointId })
  }
  get selectedRouteFk(): number | undefined {
    return this.#state.selectedRouteFk
  }
  set selectedRouteFk(selectedRouteFk: number | undefined) {
    this.#write({ selectedRouteFk })
  }
  /** The stage sets it per gesture from a screen-px radius, so the reach stays the same on screen at any zoom. */
  get snapTolerance(): Reach {
    return this.#state.snapTolerance
  }
  set snapTolerance(snapTolerance: Reach) {
    this.#write({ snapTolerance })
  }
  /** Switching photos drops a selected route with no line there: a point placed for it lands nowhere. */
  get topoId(): number | undefined {
    return this.#state.topoId
  }
  set topoId(id: number | undefined) {
    this.#write({ topoId: id })
    this.#dropOrphanSelection()
  }

  /** `undefined` means "not knowable yet", not "no lines": see the bail in {@link TopoEditor.#apply}. */
  #committedFor: (topoId: number) => EditLine[] | undefined

  #store: EditorStore

  get #state(): EditorState {
    return this.#store.get()
  }

  constructor(committedFor: (topoId: number) => EditLine[] | undefined, store: EditorStore) {
    this.#committedFor = committedFor
    this.#store = store
  }

  /** Add an (empty) line for a route and select it: the target of the next placed points. */
  addLine(routeFk: number): void {
    this.#apply((lines) => {
      if (!lines.some((line) => line.routeFk === routeFk)) {
        lines.push({ points: [], routeFk, topType: 'top' })
      }
    })
    this.#write({ selectedRouteFk: routeFk })
  }

  /** Hold a snapshot for a drag gesture; it becomes an undo step only if the gesture mutates. */
  beginStroke(): void {
    if (this.topoId != null) this.#write({ pending: { lines: this.currentLines, topoId: this.topoId } })
  }

  /** Each route this doc drew, redrew or erased since the capture, as `saveTopoLines` sends it. */
  changesFor(topoId: number): LineChange[] {
    const before = drawn(this.#state.captured.get(topoId) ?? [])
    const now = this.savedLinesFor(topoId)
    return this.touchedFor(topoId).map((routeFk) => {
      const was = before.find((line) => line.routeFk === routeFk)
      const line = now.find((saved) => saved.routeFk === routeFk)
      return {
        line: line == null ? null : { path: line.path, topType: line.topType },
        routeFk,
        was: was == null ? null : { path: storedPath(was), topType: was.topType },
      }
    })
  }

  deletePoint(pointId: string): void {
    this.#apply((lines) => {
      const line = lineWith(lines, pointId)
      if (line != null) line.points = line.points.filter((point) => point.id !== pointId)
    })
    if (this.selectedPointId === pointId) this.#write({ selectedPointId: undefined })
  }

  /** The device's drawn lines by route, as a line conflict compares them; undefined while unknowable. */
  deviceLines(topoId: number): Record<number, LineValue> | undefined {
    const committed = this.#committedFor(topoId)
    return committed && Object.fromEntries(drawn(committed).map((line) => [line.routeFk, valueOf(line)!]))
  }

  /** Revert the current topo to its committed lines. */
  discard(): void {
    if (this.topoId != null) this.forget(this.topoId)
    this.#write({ pointType: undefined, selectedPointId: undefined })
  }

  /** Revert every topo (used when leaving the editor). */
  discardAll(): void {
    const { captured, docs, future, past, saved } = EMPTY
    this.#write({
      captured,
      docs,
      future,
      past,
      pending: undefined,
      pointType: undefined,
      saved,
      selectedPointId: undefined,
    })
  }

  /** Move a whole line by a normalized delta (drag the line, not a single point). */
  dragLine(routeFk: number, dx: number, dy: number): void {
    this.#apply((lines) => {
      const line = lines.find((l) => l.routeFk === routeFk)
      if (line != null) {
        for (const point of line.points) moveBy(point, dx, dy)
      }
    }, false)
  }

  /** Move a point during a drag: no undo snapshot (call `beginStroke` at drag start).
   *  Returns the point it snapped onto, so the stage need not scan again to draw the ring. */
  dragPoint(pointId: string, x: number, y: number): TopoPoint | undefined {
    // Snapping shares a hold BETWEEN lines, so the dragged point's whole line is excluded: two
    // points of one line never sit on the same hold, adjacent (a collapsed segment) or not.
    const own = lineWith(this.currentLines, pointId)
    const target = this.snapTargetAt(x, y, own?.points.map((p) => p.id) ?? [pointId])
    const at = target ?? { x, y }
    this.#apply((lines) => {
      const point = pointIn(lines, pointId)
      if (point != null) {
        point.x = at.x
        point.y = at.y
      }
    }, false)
    return target
  }

  /** Discard an uncommitted pre-gesture snapshot (gesture ended without mutating). */
  endStroke(): void {
    this.#write({ pending: undefined })
  }

  /** Drop a topo's local doc and history, e.g. after its lines are saved or the topo is deleted. */
  forget(topoId: number): void {
    const { captured, docs, future, past, saved } = this.#state
    this.#write({
      captured: without(captured, topoId),
      docs: without(docs, topoId),
      future: without(future, topoId),
      past: without(past, topoId),
      saved: without(saved, topoId),
    })
  }

  /** Whether a topo still has a local working doc (kept until the saved lines are back, or discarded). */
  hasDoc(topoId: number): boolean {
    return this.#state.docs.has(topoId)
  }

  /** Insert a middle point right after `afterPointId` (the ghost `+` between two points). */
  insertMiddleAfter(afterPointId: string, x: number, y: number): void {
    // Both neighbours are in range from their own midpoint; snapping to either collapses the segment.
    const own = lineWith(this.currentLines, afterPointId)?.points ?? []
    const after = own.findIndex((point) => point.id === afterPointId)
    const neighbours = own.slice(after, after + 2).map((point) => point.id)
    const at = this.snapTargetAt(x, y, neighbours) ?? { x, y }
    this.#apply((lines) => {
      lineWith(lines, afterPointId)?.points.splice(after + 1, 0, { id: newPointId(), type: 'middle', x: at.x, y: at.y })
    })
  }

  isDirty(topoId: number): boolean {
    const doc = this.#state.docs.get(topoId)
    if (doc == null) return false
    const baseline = this.#state.saved.get(topoId) ?? signature(this.#committedFor(topoId) ?? [])
    return signature(doc) !== baseline
  }

  /** A route's line in this topo's doc, for a conflict's Mine | Theirs switch. */
  lineAccess(topoId: number, routeFk: number): { set(value: unknown): void; value(): LineValue | undefined } {
    return {
      set: (value) => {
        this.topoId = topoId
        this.#apply((lines) =>
          replaceLine(lines, routeFk, value == null ? undefined : toEditLine(routeFk, value as LineValue)),
        )
      },
      value: () => valueOf(this.lines(topoId).find((line) => line.routeFk === routeFk)),
    }
  }

  /** Working lines for a topo: the local doc if it has been touched, else the committed set. */
  lines(topoId: number): EditLine[] {
    return this.#state.docs.get(topoId) ?? this.#committedFor(topoId) ?? []
  }

  /** Stamp the just-saved signature as the dirty baseline (called after `saveTopoLines` resolves). */
  markSaved(topoId: number): void {
    const lines = this.lines(topoId)
    const { captured, saved } = this.#state
    this.#write({
      // Without the synced `path`: the save stored every line as serialized, redrawn ones included.
      captured: having(
        captured,
        topoId,
        lines.map(({ path: _, ...line }) => line),
      ),
      saved: having(saved, topoId, signature(lines)),
    })
  }

  /** Move a single point by a normalized delta with no snapping: for keyboard nudges. */
  movePointBy(pointId: string, dx: number, dy: number): void {
    this.#apply((lines) => {
      const point = pointIn(lines, pointId)
      if (point != null) moveBy(point, dx, dy)
    }, false)
  }

  /** Place a point of the armed kind on the current line at (x, y) in normalized 0-1 space.
   *  Returns what the press resolved to: the caller must not re-derive it, because this resolves
   *  again at commit and a line syncing in mid-gesture can flip the answer under a stale preview. */
  place(x: number, y: number): 'place' | 'select' | undefined {
    const intent = this.placementIntentAt(x, y)
    if (intent == null) return undefined
    if (intent.kind === 'select') {
      this.selectPoint(intent.point.id)
      return 'select'
    }
    const type = this.pointType!
    this.#apply((lines) => {
      const line = lines.find((l) => l.routeFk === this.selectedRouteFk)
      if (line != null) insertByType(line, { id: newPointId(), type, x: intent.x, y: intent.y })
    })
    return 'place'
  }

  /** What a release at (x, y) would do while armed, for the stage's preview and {@link place} alike. A point of the
   *  current line is selected, as a line never puts two on one hold; another line's hold is shared. */
  placementIntentAt(x: number, y: number): PlacementIntent | undefined {
    const line = this.currentLine
    // No line for the route on this photo (after an undo, or before lines sync): nothing would land.
    if (this.pointType == null || line == null) return undefined
    const own = nearestWithin(line.points, x, y, this.snapTolerance)
    if (own != null) return { kind: 'select', point: own }
    const ownIds = line.points.map((point) => point.id)
    const snapped = this.snapTargetAt(x, y, ownIds)
    const at = snapped ?? { x, y }
    return { kind: 'place', snapped, x: at.x, y: at.y }
  }

  /** After a refused save: the doc's touched routes laid on the device's lines, so the next save replaces nothing else. */
  rebase(topoId: number): void {
    const committed = this.#committedFor(topoId)
    if (committed == null) return
    const mine = this.lines(topoId)
    const next = [...committed]
    for (const routeFk of this.touchedFor(topoId)) {
      replaceLine(
        next,
        routeFk,
        mine.find((line) => line.routeFk === routeFk),
      )
    }
    this.#pushUndo(topoId)
    const { captured, docs } = this.#state
    this.#write({ captured: having(captured, topoId, committed), docs: having(docs, topoId, next) })
  }

  redo(): void {
    this.#step('future', 'past')
  }

  /** Remove a route's line from the current photo (kept local until Save). */
  removeLine(routeFk: number): void {
    this.#apply((lines) => replaceLine(lines, routeFk, undefined))
    if (this.selectedRouteFk === routeFk) this.#write({ selectedRouteFk: undefined })
  }

  /** Takes a deleted route out of every topo's lines and steps, so neither a save nor an undo brings it back:
   *  its foreign key is gone. */
  removeRouteEverywhere(routeFk: number): void {
    const strip = (lines: EditLine[]): EditLine[] => lines.filter((line) => line.routeFk !== routeFk)
    const stripStack = (stack: EditLine[][]) => stack.map(strip)
    const { docs, future, past, pending } = this.#state
    this.#write({
      docs: mapped(docs, strip),
      future: mapped(future, stripStack),
      past: mapped(past, stripStack),
      // The in-flight gesture's snapshot too, or a route deleted mid-gesture comes back on the next undo.
      pending: pending && { ...pending, lines: strip(pending.lines) },
    })
    if (this.selectedRouteFk === routeFk) this.#write({ selectedRouteFk: undefined })
  }

  /** Lays refused saves, oldest first, on the device's lines: each change's route takes its line or loses it.
   *  One undo step, and the capture stays the device's, so the next save changes what is there now. */
  restore(topoId: number, saves: { changes: Pick<LineChange, 'line' | 'routeFk'>[] }[]): void {
    this.topoId = topoId
    this.#apply((lines) => {
      for (const { line, routeFk } of saves.flatMap((save) => save.changes)) {
        replaceLine(lines, routeFk, line == null ? undefined : toEditLine(routeFk, line))
      }
    })
  }

  /** Serialize a topo's drawn lines for `saveTopoLines` (empty lines are dropped). */
  savedLinesFor(topoId: number): SavedLine[] {
    return this.lines(topoId).flatMap((line) => {
      const value = valueOf(line)
      return value == null ? [] : [{ ...value, routeFk: line.routeFk }]
    })
  }

  /** Select a point handle (tap): its type and a delete action surface in the card. */
  selectPoint(pointId: string | undefined): void {
    this.#write({ pointType: undefined, selectedPointId: pointId })
  }

  selectRoute(routeFk: number | undefined): void {
    this.#write({ pointType: undefined, selectedPointId: undefined, selectedRouteFk: routeFk })
  }

  setTopType(topType: TopType): void {
    this.#apply((lines) => {
      const line = lines.find((l) => l.routeFk === this.selectedRouteFk)
      if (line != null) line.topType = topType
    })
  }

  snapTargetAt(x: number, y: number, excludeIds: readonly string[] = []): TopoPoint | undefined {
    const candidates = this.currentLines
      .flatMap((line) => line.points)
      .filter((point) => !excludeIds.includes(point.id))
    return nearestWithin(candidates, x, y, this.snapTolerance)
  }

  /** True once the committed lines have caught up to what was saved: safe to drop the local doc. */
  syncedWithCommitted(topoId: number): boolean {
    const saved = this.#state.saved.get(topoId)
    const committed = this.#committedFor(topoId)
    return saved != null && committed != null && signature(committed) === saved
  }

  /** Routes whose line this topo's doc drew, redrew or erased since the capture: a restore's own lines. */
  touchedFor(topoId: number): number[] {
    const before = lineSignatures(this.#state.captured.get(topoId) ?? [])
    const now = lineSignatures(this.lines(topoId))
    return [...new Set([...before.keys(), ...now.keys()])]
      .filter((routeFk) => before.get(routeFk) !== now.get(routeFk))
      .sort((a, b) => a - b)
  }

  undo(): void {
    this.#step('past', 'future')
  }

  /** Mutate the current topo's doc. `snapshot` records an undo step first (skip it mid-gesture). */
  #apply(mutate: (lines: EditLine[]) => void, snapshot = true): void {
    const id = this.topoId
    if (id == null) return
    // The first edit is the last moment the device's lines can be captured. Gated here, as the card and the keys
    // come through here too: a capture of lines not known yet would stay for the whole session.
    if (!this.#state.docs.has(id)) {
      const committed = this.#committedFor(id)
      if (committed == null) return
      this.#write({ captured: having(this.#state.captured, id, committed) })
    }
    if (snapshot) this.#pushUndo(id)
    else this.#commitPending(id)
    const next = cloneLines(this.lines(id))
    mutate(next)
    this.#write({ docs: having(this.#state.docs, id, next) })
  }

  /** Promote a pending pre-gesture snapshot into an undo step, on the first real mutation. */
  #commitPending(id: number): void {
    const { pending } = this.#state
    if (pending != null && pending.topoId === id) {
      this.#pushUndo(id, pending.lines)
    }
  }

  #dropOrphanSelection(): void {
    if (this.selectedRouteFk != null && this.currentLine == null) this.selectRoute(undefined)
  }

  #pushUndo(topoId: number, lines = this.lines(topoId)): void {
    const { future, past } = this.#state
    this.#write({
      future: without(future, topoId),
      past: having(past, topoId, [...(past.get(topoId) ?? []), lines]),
      pending: undefined,
    })
  }

  /** Swaps the current topo's lines with the newest entry of `from`, and keeps them on `to`. */
  #step(from: 'future' | 'past', to: 'future' | 'past'): void {
    const id = this.topoId
    const state = this.#state
    const stack = id == null ? undefined : state[from].get(id)
    if (id == null || stack == null || stack.length === 0) return
    this.#write({
      docs: having(state.docs, id, stack[stack.length - 1]),
      [from]: having(state[from], id, stack.slice(0, -1)),
      [to]: having(state[to], id, [...(state[to].get(id) ?? []), this.lines(id)]),
    })
    this.#dropOrphanSelection()
  }

  /** Skips a change that changes nothing, so an effect that reads and writes the editor comes to rest. */
  #write(change: Partial<EditorState>): void {
    const state = this.#state
    const keys = Object.keys(change) as (keyof EditorState)[]
    if (keys.some((key) => !Object.is(state[key], change[key]))) this.#store.set({ ...state, ...change })
  }
}
