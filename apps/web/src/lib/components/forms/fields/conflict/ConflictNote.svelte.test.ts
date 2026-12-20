import '$lib/components/forms/core/screen.fixture'
import { fireEvent, render } from '@testing-library/svelte'
import { createRawSnippet } from 'svelte'
import { expect, it } from 'vitest'
import ConflictNote_Fixture from './ConflictNote.fixture.svelte'
import ConflictNote from './ConflictNote.svelte'

const view = {
  at: null,
  by: 4,
  offline: false,
  other: '',
  pick: () => {},
  side: 'mine',
  theirsReady: true,
  typed: () => {},
}

it('holds a placeholder where the author goes until their row syncs, never "Someone else"', () => {
  const label = createRawSnippet(() => ({ render: () => '<span>Grade</span>' }))
  const { container } = render(ConflictNote, { author: { id: 4, name: '' }, label, view: view as never, you: false })
  const sentence = container.querySelector('p.sr-only')

  expect(sentence?.querySelector('.animate-pulse')).toBeTruthy()
  expect(sentence?.textContent?.trim()).toBe('changed this while you were editing')
})

it('picks Mine after Theirs without throwing while the conflict slides away', async () => {
  const errors: unknown[] = []
  const record = (event: ErrorEvent) => errors.push(event.error)
  window.addEventListener('error', record)
  // jsdom has no WAAPI: the stub holds the inset mid-slide, where the switch is still mounted.
  Element.prototype.animate = (() => ({ cancel() {} })) as never
  const screen = render(ConflictNote_Fixture, { side: 'theirs' })

  await fireEvent.click(screen.getByRole('radio', { name: 'Mine' }))
  await new Promise((resolve) => setTimeout(resolve, 300))
  window.removeEventListener('error', record)

  expect(errors).toEqual([])
})
