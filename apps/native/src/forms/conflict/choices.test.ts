import type { Conflict } from '@grnyte/shared/queue/queue'
import { expect, it, vi } from 'vitest'
import { m } from '../../paraglide/messages'
import {
  arrived,
  asked,
  lineOf,
  picked,
  refused,
  seedPast,
  shown,
  sideOf,
  typed,
  type Choice,
  type Side,
} from './choices'

const SEED = { description: '', name: 'North' }
const MINE = { description: '', name: 'North face' }
const THEIRS = { description: '', name: 'North wall' }
const LATER = { description: '', name: 'North side' }
const conflict = (field = 'name'): Conflict => ({ at: '2026-12-28T10:00:00Z', by: 2, field })

const refusal = () => refused([], [conflict()], SEED, MINE)
const open = () => arrived(refusal(), THEIRS)
const show = (choice: Choice, value: string, pick: (side: Side) => void = () => undefined) =>
  shown(choice, value, { author: 'Anna', you: false }, pick)

it('starts on the own version, and knows no other until it is on the device', () => {
  expect(refusal()).toMatchObject([{ field: 'name', mine: 'North face', picks: 0 }])
  expect(sideOf(refusal()[0], 'North face')).toBe('mine')
  expect(seedPast(refusal(), SEED)).toEqual(SEED)
  expect(arrived(refusal(), undefined)[0]).not.toHaveProperty('theirs')
  // An empty text is no sign of theirs either.
  expect(sideOf(refusal()[0], '')).toBe('mine')
})

it('does not take the row from before the save for the other version', () => {
  expect(arrived(refusal(), SEED)[0].theirs).toBeUndefined()
})

it('waits for a field that is not known yet, and takes the others', () => {
  const held = refused(
    [],
    [conflict(), conflict('pin')],
    { ...SEED, pin: { lat: 47, long: 8 } },
    { ...MINE, pin: null },
  )
  const [name, pin] = arrived(held, { ...THEIRS, pin: undefined })
  expect(name.theirs).toBe('North wall')
  expect(pin).not.toHaveProperty('theirs')
})

it('changes sides there and back without losing the own text', () => {
  const there = picked(open(), 'name', 'theirs')
  expect(there.value).toBe('North wall')
  expect(sideOf(there.held[0], there.value)).toBe('theirs')
  expect(picked(there.held, 'name', 'mine').value).toBe('North face')
})

it('counts each press, but no typing', () => {
  const { held } = picked(open(), 'name', 'theirs')
  expect(held[0].picks).toBe(1)
  expect(typed(held, { name: 'North wall!' })[0].picks).toBe(1)
})

it('makes a text typed over the other version the own one', () => {
  const held = typed(picked(open(), 'name', 'theirs').held, { name: 'North wall left' })
  expect(sideOf(held[0], 'North wall left')).toBe('mine')
  expect(picked(held, 'name', 'mine').value).toBe('North wall left')
})

it('keeps the last own text when the other version is typed by hand', () => {
  const held = typed(open(), { name: 'North wall' })
  expect(sideOf(held[0], 'North wall')).toBe('theirs')
  expect(picked(held, 'name', 'mine').value).toBe('North face')
})

it('keeps what is typed before the other version arrives', () => {
  const held = arrived(typed(refusal(), { name: 'North edge' }), THEIRS)
  expect(picked(held, 'name', 'mine').value).toBe('North edge')
})

it.each([
  { empty: '', field: 'name', side: 'mine' },
  { empty: '', field: 'name', side: 'theirs' },
  { empty: null, field: 'year', side: 'mine' },
  { empty: null, field: 'year', side: 'theirs' },
] as const)('makes a cleared $field the own version, from $side', ({ empty, field, side }) => {
  const seed = { name: 'North', year: 1995 }
  const refusedBoth = refused([], [conflict('name'), conflict('year')], seed, { name: 'North face', year: 1998 })
  const held = picked(arrived(refusedBoth, { name: 'North wall', year: 1999 }), field, side).held
  const cleared = typed(held, { [field]: empty })
  const choice = cleared.find((one) => one.field === field)!
  expect(sideOf(choice, empty)).toBe('mine')
  expect(picked(cleared, field, 'mine').value).toBe(empty)
  expect(picked(cleared, field, 'theirs').value).toBe(field === 'name' ? 'North wall' : 1999)
})

it('takes the empty other version for the chosen one after clearing, and keeps the last own text', () => {
  const cleared = typed(arrived(refusal(), { ...THEIRS, name: '' }), { name: '' })
  expect(sideOf(cleared[0], '')).toBe('theirs')
  expect(picked(cleared, 'name', 'mine').value).toBe('North face')
})

it('leaves the other fields alone', () => {
  expect(typed(open(), { description: 'By the river' })).toEqual(open())
  expect(seedPast(open(), SEED)).toEqual({ description: '', name: 'North wall' })
})

it('names the version the person was shown, not a third one that came since', () => {
  expect(seedPast(arrived(open(), LATER), SEED).name).toBe('North wall')
})

it('starts over when the field is refused again', () => {
  const { held } = picked(picked(open(), 'name', 'theirs').held, 'name', 'mine')
  const again = refused(held, [conflict()], seedPast(held, SEED), MINE)
  expect(again).toMatchObject([{ mine: 'North face', picks: 2 }])
  expect(again[0].theirs).toBeUndefined()
  expect(arrived(again, THEIRS)[0].theirs).toBeUndefined()
  expect(arrived(again, LATER)[0].theirs).toBe('North side')
  // The save named the first other version. The form opened with 'North', which nobody was asked about.
  expect(seedPast(again, SEED).name).toBe('North wall')
})

it('asks the server about a field until the other version is there', () => {
  expect(asked(refusal())).toEqual({ name: 'North' })
  expect(asked(open())).toEqual({})
  // Refused again: the save named the first other version.
  expect(asked(refused(open(), [conflict()], THEIRS, MINE))).toEqual({ name: 'North wall' })
})

it('says when a field was refused again, and only of the latest refusal', () => {
  expect(lineOf([])).toBeUndefined()
  const first = lineOf(open())
  expect(first).toContain('1')
  const again = refused(open(), [conflict()], SEED, MINE)
  expect(lineOf(again)).not.toBe(first)
  const both = lineOf(refused(open(), [conflict('description')], SEED, MINE))
  expect(both).toContain('2')
  // One again and one new: both wait for a choice.
  expect(lineOf(refused(open(), [conflict(), conflict('description')], SEED, MINE))).toBe(both)
})

it('says of a refused edit that the change came while offline, until it is refused again', () => {
  const opened = open().map((choice) => ({ ...choice, offline: true }))
  expect(lineOf(opened)).toBe(m.queued_conflictCountOffline({ count: 1 }))
  expect(lineOf(refused(opened, [conflict()], SEED, MINE))).toBe(m.queued_conflictAgainEditing({ count: 1 }))
})

it('keeps the choice of a field when only another one is refused', () => {
  const { held } = picked(open(), 'name', 'theirs')
  const both = refused(held, [conflict('description')], SEED, { description: 'Mine', name: 'North wall' })
  expect(both.map(({ field }) => field)).toEqual(['name', 'description'])
  expect(both[0]).toEqual(held[0])
})

it('answers the same choice while nothing arrives, so that a render can end', () => {
  const held = open()
  expect(arrived(held, LATER)[0]).toBe(held[0])
})

it('names the version that is not shown', () => {
  const [choice] = open()
  expect(show(choice, 'North face')).toMatchObject({
    choice: { author: 'Anna', name: 'name', ready: true, side: 'mine' },
    other: 'North wall',
    version: '0',
  })
  expect(show(choice, 'North wall')).toMatchObject({ choice: { side: 'theirs' }, other: 'North face' })
  expect(show(refusal()[0], 'North face')).toMatchObject({ choice: { ready: false }, other: undefined })
})

it('takes a press on the other side only', () => {
  const pick = vi.fn()
  const { onPick } = show(open()[0], 'North face', pick).choice
  onPick('mine')
  expect(pick).not.toHaveBeenCalled()
  onPick('theirs')
  expect(pick).toHaveBeenCalledExactlyOnceWith('theirs')
})
