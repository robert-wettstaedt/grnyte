import { GRADE_COLORS, UNGRADED_COLOR } from '@grnyte/shared/theme/colors'
import { convertPathToPoints } from '@grnyte/shared/topo/path'
import { expect, test } from 'vitest'
import { drawingOf, markingOf, spaceOf, stageOf, type LineInput } from './draw'

const SPACE = { height: 1000, width: 2000 }
const line = (id: number, path: string, more: Partial<LineInput> = {}): LineInput => ({
  gradeFk: undefined,
  id,
  points: convertPathToPoints(path),
  topType: 'top',
  ...more,
})
const draw = (lines: LineInput[]) => drawingOf(lines, SPACE, { height: 600, width: 400 })

test('the space is the stored photo, else its shape, else nothing yet', () => {
  expect(spaceOf({ height: 3000, width: 4000 }, 2)).toEqual({ height: 3000, width: 4000 })
  expect(spaceOf({}, 2)).toEqual({ height: 1000, width: 2000 })
  expect(spaceOf({ width: 4000 }, undefined)).toBeUndefined()
})

test('a width in dp is told in the photo’s own units', () => {
  expect(draw([]).drawn).toEqual({ height: 200, width: 400 })
  expect(draw([]).dp).toBe(5)
  expect(draw([]).unit).toBe(16)
})

test('fractions are scaled to the space, in the grade’s colour', () => {
  const [drawn] = draw([line(1, 'M0.5,0.8 L0.5,0.2 Z', { gradeFk: 3 })]).lines
  expect(drawn.d).toBe('M1000,800 C1000,700 1000,300 1000,200')
  expect(drawn.color).toBe(GRADE_COLORS[0])
  expect(drawn.bracket).toBe('')
})

test('a start hold two lines share is drawn once, in the colour of the later one', () => {
  const { holds } = draw([
    line(1, 'M0.5,0.8 L0.2,0.2 Z', { gradeFk: 3 }),
    line(2, 'M0.5,0.8 L0.8,0.2 Z'),
    line(3, 'M0.9,0.8 L0.9,0.2 Z'),
  ])
  expect(holds).toMatchObject([
    { color: UNGRADED_COLOR, ids: [1, 2], x: 1000, y: 800 },
    { ids: [3], x: 1800 },
  ])
})

test('a line from before is marked as one and leaves the start holds to the lines of today', () => {
  const { holds, lines } = draw([
    line(-1, 'M0.5,0.8 L0.3,0.2 Z', { ghost: true }),
    line(-2, 'M0.1,0.8 L0.1,0.2 Z', { ghost: true }),
    line(1, 'M0.5,0.8 L0.5,0.2 Z', { gradeFk: 3 }),
  ])
  expect(lines.map(({ color, ghost }) => [color, ghost ?? false])).toEqual([
    [UNGRADED_COLOR, true],
    [UNGRADED_COLOR, true],
    [GRADE_COLORS[0], false],
  ])
  expect(holds).toMatchObject([{ color: GRADE_COLORS[0], ids: [1], x: 1000, y: 800 }])
  expect(holds).toHaveLength(1)
})

test('the number hangs under the start and stays inside the frame', () => {
  const [high, low, none] = draw([
    line(1, 'M0.5,0.5 L0.5,0.2 Z', { number: 1 }),
    line(2, 'M0.7,0.99 L0.7,0.2 Z', { gradeFk: 20, number: 12 }),
    line(3, 'M0.9,0.8 L0.9,0.2 Z'),
  ]).lines
  expect(high.badge).toMatchObject({ r: 24, text: '1', textColor: '#18181b', x: 1000, y: 548 })
  expect(low.badge).toMatchObject({ text: '12', textColor: '#ffffff', y: 1000 - 16 * 1.6 })
  expect(none.badge).toBeUndefined()
})

test('the end marker: a bar for a top, an arrow for a top out, none without a top', () => {
  const [top, out, open] = draw([
    line(1, 'M0.5,0.8 L0.5,0.2 Z'),
    line(2, 'M0.5,0.8 L0.5,0.2 Z', { topType: 'topout' }),
    line(3, 'M0.5,0.8 L0.5,0.2'),
  ]).lines
  expect(top.marker).toBe('M977.6,200 L1022.4,200')
  expect(out.marker).toContain('L1000,184')
  expect(open.marker).toBe('')
})

test('the stage draws nothing until the photo has a shape', () => {
  const box = { height: 600, width: 400 }
  const lines = [line(1, 'M0.5,0.8 L0.5,0.2 Z')]
  expect(stageOf({}, undefined, lines, box)).toEqual({
    aspect: undefined,
    drawing: undefined,
    pixels: undefined,
    shrunk: 1,
  })
  const loaded = stageOf({}, 2, lines, box)
  expect(loaded).toMatchObject({ aspect: 2, pixels: undefined })
  expect(loaded.drawing?.drawn).toEqual({ height: 200, width: 400 })
  // The stored size wins over the loaded shape.
  const stored = stageOf({ height: 3000, width: 4000 }, 2, lines, box)
  expect(stored).toMatchObject({ pixels: 12_000_000 })
  expect(stored.aspect).toBeCloseTo(4 / 3)
  expect(stored.drawing?.space).toEqual({ height: 3000, width: 4000 })
})

test('above a raised sheet the stage is drawn smaller, and its lines keep their width on the screen', () => {
  const box = { height: 600, width: 400 }
  const lines = [line(1, 'M0.5,0.8 L0.5,0.2 Z')]
  const whole = stageOf({ height: 1000, width: 1000 }, undefined, lines, box)
  expect(whole.shrunk).toBe(1)
  expect(whole.painted?.dp).toBe(whole.drawing?.dp)
  const half = stageOf({ height: 1000, width: 1000 }, undefined, lines, box, { height: 1200, width: 800 })
  expect(half.shrunk).toBe(0.5)
  expect(half.painted?.dp).toBe(5)
  expect(half.drawing?.dp).toBe(2.5)
})

test('the marked line stands over the dimmed others, and the one marked before it leaves', () => {
  const drawing = draw([line(1, 'M0.1,0.8 L0.1,0.2'), line(2, 'M0.5,0.8 L0.5,0.2')])
  expect(markingOf(drawing, undefined, undefined)).toEqual({ dim: 1, gone: undefined, line: undefined })
  expect(markingOf(drawing, 2, 1)).toMatchObject({ dim: 0.33, gone: { id: 1 }, line: { id: 2 } })
  expect(markingOf(drawing, undefined, 2)).toMatchObject({ dim: 1, gone: { id: 2 } })
  // Marked again at once: it does not leave while it is marked.
  expect(markingOf(drawing, 2, 2).gone).toBeUndefined()
  expect(markingOf(drawing, 9, undefined).dim).toBe(1)
  expect(markingOf(undefined, 1, 2)).toEqual({ dim: 1, gone: undefined, line: undefined })
})
