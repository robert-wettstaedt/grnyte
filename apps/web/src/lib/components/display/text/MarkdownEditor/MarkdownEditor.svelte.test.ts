import { fireEvent, render, screen, waitFor } from '@testing-library/svelte'
import { flushSync } from 'svelte'
import { afterEach, beforeAll, expect, it, vi } from 'vitest'
import MarkdownEditor from './MarkdownEditor.svelte'
import Fixture from './MarkdownEditorFixture.svelte'

vi.mock('$lib/components/display/entity/EntitySearch/search.svelte', () => ({
  entitySearch: () => ({ flat: [], groups: [], outcome: undefined, resolveLabel: () => '' }),
}))
vi.mock('$lib/components/display/text/Markdown/references.svelte', () => ({ markdownReferences: () => ({ data: [] }) }))
// jsdom focuses the URL field before the dialog's trap starts, a browser has the trigger focused then.
vi.mock('./LinkForm.svelte', () => ({ default: () => {} }))
vi.mock('$lib/ui/context/motion.svelte', () => ({ motion: () => 0, prefersStill: () => true }))
vi.stubGlobal('matchMedia', () => ({ addEventListener() {}, matches: false, removeEventListener() {} }))

// Modal fetches its desktop branch on first render, and a cold transform outlasts a test's timeout.
beforeAll(() => import('$lib/components/overlay/Modal/Modal.desktop.svelte'), 30_000)
afterEach(() => vi.restoreAllMocks())

async function openLinkDialog(compact: boolean) {
  vi.stubGlobal('matchMedia', () => ({ addEventListener() {}, matches: true, removeEventListener() {} }))
  // jsdom has no layout, so without a box the dialog's focus trap finds nothing to focus and stays off.
  const boxes = () => [new DOMRect(0, 0, 1, 1)] as unknown as DOMRectList
  vi.spyOn(Element.prototype, 'getClientRects').mockImplementation(boxes)
  Range.prototype.getClientRects = boxes
  Range.prototype.getBoundingClientRect = () => new DOMRect()
  ;(Text.prototype as unknown as Element).getClientRects = boxes
  const view = render(MarkdownEditor, { compact, value: 'words' })
  const editable = view.container.querySelector<HTMLElement>('.ProseMirror')!
  editable.focus()
  flushSync()

  const trigger = screen.getByRole('button', { name: 'Insert' })
  trigger.focus()
  await fireEvent.click(trigger)
  const dialog = await screen.findByRole('dialog')
  await waitFor(() => expect(dialog.contains(document.activeElement)).toBe(true))
  return { editable, trigger, view }
}

it('is removed while focused without an unsafe mutation', async () => {
  const view = render(Fixture, { shown: true, value: 'words' })
  flushSync()
  const editable = view.container.querySelector('.ProseMirror')!

  // Chrome fires `blur` synchronously while a focused element is removed; jsdom does not.
  const remove = Element.prototype.remove
  const blurred = vi.fn()
  vi.spyOn(Element.prototype, 'remove').mockImplementation(function (this: Element) {
    if (this.contains(editable)) {
      blurred()
      editable.dispatchEvent(new FocusEvent('blur'))
    }
    remove.call(this)
  })

  const errors: string[] = []
  const record = (event: ErrorEvent) => {
    errors.push(event.message)
    event.preventDefault()
  }
  window.addEventListener('error', record)
  await view.rerender({ shown: false })
  flushSync()
  window.removeEventListener('error', record)

  expect(blurred).toHaveBeenCalled()
  expect(errors).toEqual([])
})

it.each([false, true])('has focus again once the desktop link dialog closes, compact: %s', async (compact) => {
  const { editable, trigger } = await openLinkDialog(compact)
  // The editor's next-frame focus lands while the trap still holds, as it does in a browser.
  vi.stubGlobal('requestAnimationFrame', (frame: FrameRequestCallback) => (queueMicrotask(() => frame(0)), 0))
  await fireEvent.keyDown(document.activeElement!, { key: 'Escape' })

  // Past the trap's own deferred return of focus, which is what used to win.
  await new Promise((resolve) => setTimeout(resolve, 100))
  expect(document.activeElement).toBe(editable)
  // The compact toolbar stayed up under its own dialog, rather than folding and coming back.
  expect(trigger.isConnected).toBe(true)
})

it('can be removed while its desktop link dialog is open', async () => {
  const { view } = await openLinkDialog(false)
  view.unmount()
  // The focus trap asks for its return target on a timer; a throw there fails the whole run.
  await new Promise((resolve) => setTimeout(resolve, 100))
  expect(screen.queryByRole('dialog')).toBeNull()
})
