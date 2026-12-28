import { event } from '@grnyte/shared/entities/feed/event/event.harness'
import { groupEvents } from '@grnyte/shared/entities/feed/event/grouping'
import { describe, expect, it } from 'vitest'
import { changedIn, changeOf } from '../changed'
import { runsOf, spokenText, type TextChange } from './runs'

/** The change as the shared rule makes it, from the texts before and after an edit. */
const edit = (oldValue?: string, newValue?: string) => {
  const changes = [{ columnName: 'description', newValue, objectId: undefined, objectType: undefined, oldValue }]
  const [group] = groupEvents([event({ changes, id: 1, objectId: 1, objectType: 'route', verb: 'update' })])
  return changeOf(changedIn(group)[0].lines[0]) as TextChange
}
/** The runs as one text: -gone- and +new+. */
const marked = (before: string, after: string) =>
  runsOf(edit(before, after))
    ?.map(({ kind, value }) => (kind === 'added' ? `+${value}+` : kind === 'removed' ? `-${value}-` : value))
    .join('')

const FILLER = 'The first block has the easiest routes and a flat landing, and the steep ones stand further up. '

describe('runsOf', () => {
  it('shows a short text in full, with a space between a word and its replacement', () => {
    expect(marked('Start on the left edge.', 'Start on the low right edge.')).toBe(
      'Start on the -left- +low right+ edge.',
    )
  })

  it('adds no space where the words bring their own', () => {
    expect(marked('Start low \n\nThen up the edge.', 'Start left\n\nThen up the edge.')).toBe(
      'Start -low -+left+\n\nThen up the edge.',
    )
    expect(marked('Start low, on the edge (left)', 'Start low, on the edge   right')).toBe(
      'Start low, on the edge -(left)-+  right+',
    )
  })

  it('marks no line break of a new paragraph', () => {
    expect(marked('Start low.', 'Start low.\n\nMind the step.\nBring pads.')).toBe(
      'Start low.\n\n+Mind the step.+\n+Bring pads.+',
    )
    expect(marked('Start low.', 'Start low.\n\nMind the step.\r\n \r\nBring pads.')).toBe(
      'Start low.\n\n+Mind the step.+\r\n \r\n+Bring pads.+',
    )
  })

  it('keeps a very long new part in one piece', () => {
    const lines = 'a\n'.repeat(100_000)
    expect(runsOf(edit('Start low.', `Start low. ${lines}`))).toHaveLength(2)
  })

  it('is quick on a long gap', () => {
    const gap = ' '.repeat(200_000)
    const start = performance.now()
    expect(marked('Start low.', `Start low. new${gap}word`)).toBe(`Start low. +new${gap}word+`)
    expect(performance.now() - start).toBeLessThan(1000)
  })

  it('compares no rewritten text', () => {
    expect(
      marked(
        'Start on the left side of the arete and follow the good holds.',
        'A hard slab for small feet, best tried when it is cold.',
      ),
    ).toBeUndefined()
  })

  it('still compares a text that was only extended, or only cut', () => {
    const short = 'Nice crack.'
    expect(marked(short, `${short} ${FILLER.trim()}`)).toBe(`${short} +${FILLER.trim()}+`)
    expect(marked(`${short} ${FILLER.trim()}`, short)).toBe(`${short}- ${FILLER.trim()}-`)
  })

  it('keeps a few whole words around each change of a long text', () => {
    const text = (path: string, place: string) =>
      `${FILLER}${FILLER}Follow the ${path} uphill. ${FILLER}${FILLER}Park at the ${place} only. ${FILLER}${FILLER}`
    expect(marked(text('stream', 'church'), text('fence', 'station'))).toBe(
      '… landing, and the steep ones stand further up. Follow the -stream- +fence+ uphill. The first block has the easiest routes and a flat … landing, and the steep ones stand further up. Park at the -church- +station+ only. The first block has the easiest routes and a flat …',
    )
  })

  it('leaves a long text whole where only its spaces changed', () => {
    expect(marked(`${FILLER}${FILLER}`, `${FILLER} ${FILLER}`)).toBe(`${FILLER} ${FILLER}`)
  })
})

describe('spokenText', () => {
  it('says what went and what came in its place', () => {
    expect(spokenText('Description', edit('Start on the left edge.', 'Start on the low right edge.'))).toBe(
      'Description: Start on the, Removed left, Added low right, edge.',
    )
    expect(spokenText('Description', edit('On the left.', 'On the right.'))).toBe(
      'Description: On the, Removed left, Added right',
    )
  })

  it('says both sides of a text that was added, removed or rewritten', () => {
    expect(spokenText('Notes', edit(undefined, 'Mossy top.'))).toBe('Notes: from Not set to Mossy top.')
    expect(spokenText('Notes', edit('Mossy top.', undefined))).toBe('Notes: from Mossy top. to Not set')
    expect(spokenText('Notes', edit('Mossy', 'Clean'))).toBe('Notes: from Mossy to Clean')
  })
})
