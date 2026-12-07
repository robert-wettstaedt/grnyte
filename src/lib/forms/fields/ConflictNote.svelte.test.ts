import '$lib/forms/screen.fixture'
import { render } from '@testing-library/svelte'
import { expect, it } from 'vitest'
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
  const { container } = render(ConflictNote, { author: { id: 4, name: '' }, view: view as never, you: false })
  const sentence = container.querySelector('p span.flex-1')

  expect(sentence?.querySelector('.animate-pulse')).toBeTruthy()
  expect(sentence?.textContent?.trim()).toBe('changed this while you were editing')
})
