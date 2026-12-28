import { event } from '@grnyte/shared/entities/feed/event/event.harness'
import { groupEvents } from '@grnyte/shared/entities/feed/event/grouping'
import type { MarkdownReference } from '@grnyte/shared/markdown/remark-references'
import { describe, expect, it } from 'vitest'
import { changedIn, changeOf } from '../changed'
import { spokenText, textOf, type TextChange } from './runs'

/** The change as the shared rule makes it, from the texts before and after an edit. */
const edit = (oldValue?: string, newValue?: string) => {
  const changes = [{ columnName: 'description', newValue, objectId: undefined, objectType: undefined, oldValue }]
  const [group] = groupEvents([event({ changes, id: 1, objectId: 1, objectType: 'route', verb: 'update' })])
  return changeOf(changedIn(group)[0].lines[0]) as TextChange
}
/** The runs as one text: -gone- and +new+. */
const marked = (before: string, after: string, references: MarkdownReference[] = []) =>
  textOf(edit(before, after), references)
    .runs?.map(({ kind, value }) => (kind === 'added' ? `+${value}+` : kind === 'removed' ? `-${value}-` : value))
    .join('')

const route = (id: number, name: string): MarkdownReference => ({ id, name, type: 'routes' })

const FILLER = 'The first block has the easiest routes and a flat landing, and the steep ones stand further up. '

describe('textOf', () => {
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
    expect(textOf(edit('Start low.', `Start low. ${lines}`), []).runs).toHaveLength(2)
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

describe('names', () => {
  it('marks a swapped reference as two whole names, also where they share a word or are the same', () => {
    const swap = ['See !routes:1! first.', 'See !routes:2! first.'] as const
    expect(marked(...swap, [route(1, 'Big Wall'), route(2, 'Big Crack')])).toBe('See -Big Wall- +Big Crack+ first.')
    expect(marked(...swap, [route(1, 'Riss'), route(2, 'Riss')])).toBe('See -Riss- +Riss+ first.')
  })

  it('marks a swapped reference in a short sentence too', () => {
    expect(marked('See !routes:1!.', 'See !routes:2!.', [route(1, 'Riss'), route(2, 'Dach')])).toBe(
      'See -Riss- +Dach+.',
    )
  })

  it('shows both texts where nothing but the reference stood', () => {
    expect(textOf(edit('!routes:1!', '!routes:2!'), [route(1, 'Riss'), route(2, 'Dach')])).toEqual({
      after: 'Dach',
      before: 'Riss',
      runs: undefined,
    })
  })

  it('cuts beside a name, never through it', () => {
    // The place where the cut falls stands inside of the name.
    const text = (side: string) => `${FILLER}${FILLER}See !routes:1!, ${'then up '.repeat(5)}on the ${side}.`
    expect(marked(text('left'), text('right'), [route(1, 'Die lange Verschneidung neben dem Dach')])).toBe(
      '… Die lange Verschneidung neben dem Dach, then up then up then up then up then up on the -left- +right+.',
    )
  })
})

describe('spokenText', () => {
  it('says what went and what came in its place', () => {
    expect(spokenText('Description', textOf(edit('Start on the left edge.', 'Start on the low right edge.'), []))).toBe(
      'Description: Start on the, Removed left, Added low right, edge.',
    )
    expect(spokenText('Description', textOf(edit('On the left.', 'On the right.'), []))).toBe(
      'Description: On the, Removed left, Added right',
    )
  })

  it('says both sides of a text that was added, removed or rewritten', () => {
    expect(spokenText('Notes', textOf(edit(undefined, 'Mossy top.'), []))).toBe('Notes: from Not set to Mossy top.')
    expect(spokenText('Notes', textOf(edit('Mossy top.', undefined), []))).toBe('Notes: from Mossy top. to Not set')
    expect(spokenText('Notes', textOf(edit('Mossy', 'Clean'), []))).toBe('Notes: from Mossy to Clean')
  })

  it('says names', () => {
    const swapped = textOf(edit('See !routes:1! first.', 'See !routes:2! first.'), [route(1, 'Riss'), route(2, 'Dach')])
    expect(spokenText('Notes', swapped)).toBe('Notes: See, Removed Riss, Added Dach, first.')
    expect(spokenText('Notes', textOf(edit(undefined, 'By !routes:1!'), [route(1, 'Riss')]))).toBe(
      'Notes: from Not set to By Riss',
    )
  })
})
