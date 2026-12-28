import { changeViews, type ChangeView } from '@grnyte/shared/entities/feed/event/change/change'
import { fireEvent, render } from '@testing-library/svelte'
import { expect, it, vi } from 'vitest'
import { line } from '../card/fixtures'
import ProseDiff from './ProseDiff.svelte'

vi.mock('$lib/ui/context/motion.svelte', () => ({ motion: () => 0, prefersStill: () => true }))
vi.mock('$lib/components/display/text/Markdown/references.svelte', () => ({
  markdownReferences: () => ({
    data: [
      { id: 1, name: 'Big Wall', type: 'routes' },
      { id: 2, name: 'Big Crack', type: 'routes' },
      { id: 3, missing: true, name: '', type: 'routes' },
    ],
  }),
}))

async function opened(oldValue: string | undefined, newValue: string | undefined) {
  const [change] = changeViews([line({ actorFk: 1, columnName: 'description', newValue, oldValue })])
  const view = render(ProseDiff, { change: change as Extract<ChangeView, { kind: 'prose' }> })
  await fireEvent.click(view.container.querySelector('button')!)
  return view.container
}

it('marks a swapped reference by its whole names', async () => {
  const container = await opened('See !routes:1!, not !routes:3!.', 'See !routes:2!, not !routes:3!.')

  expect(container.querySelector('del')?.textContent).toBe('Big Wall')
  expect(container.querySelector('ins')?.textContent).toBe('Big Crack')
  expect(container.textContent).toContain(', not Route not found.')
})

it('names references in a text that was added or removed', async () => {
  expect((await opened(undefined, 'By !routes:1!')).textContent).toContain('By Big Wall')
  expect((await opened('By !routes:2!', undefined)).textContent).toContain('By Big Crack')
})
