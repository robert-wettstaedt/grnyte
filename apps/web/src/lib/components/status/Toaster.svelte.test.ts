import { notifyUndo } from '$lib/ui/context/toast/toast'
import { fireEvent, render } from '@testing-library/svelte'
import { describe, expect, it, vi } from 'vitest'
import Toaster from './Toaster.svelte'

// jsdom has no matchMedia.
vi.mock('$lib/ui/context/motion.svelte', () => ({ motion: () => 0, prefersStill: () => true }))

describe('an Undo toast', () => {
  it('stays open with its button pending until the undo finished, then closes', async () => {
    const { container } = render(Toaster)
    await vi.waitFor(() => expect(container.querySelector('[data-scope="toast"][data-part="group"]')).not.toBeNull())
    let finish = () => {}
    const onClose = vi.fn()
    notifyUndo({ message: 'Route deleted', onClose, onUndo: () => new Promise<void>((resolve) => (finish = resolve)) })
    const undo = await vi.waitFor(() => {
      const button = container.querySelector<HTMLButtonElement>('[data-part="action-trigger"]')
      expect(button).not.toBeNull()
      return button!
    })

    await fireEvent.click(undo)

    await vi.waitFor(() => expect(undo.getAttribute('aria-busy')).toBe('true'))
    expect(undo.disabled).toBe(true)
    expect(container.textContent).toContain('Route deleted')

    finish()
    // Called once the exit animation has run, which a loaded run stretches past a second.
    await vi.waitFor(() => expect(onClose).toHaveBeenCalledWith(true), { timeout: 5000 })
  })
})
