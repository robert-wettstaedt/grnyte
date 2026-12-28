import { fireEvent, render, screen } from '@testing-library/svelte'
import { describe, expect, it, vi } from 'vitest'
import DialogFixture from './Dialog.fixture.svelte'
import Dialog from './Dialog.svelte'

it('runs the confirm once while it is pending, however often it is tapped', async () => {
  let settle = () => {}
  const onsave = vi.fn(() => new Promise<void>((resolve) => (settle = resolve)))
  render(Dialog, { onsave, open: true, saveText: 'Delete', title: 'Delete ascent' })
  const confirm = screen.getByRole('button', { name: 'Delete' })

  await fireEvent.click(confirm)
  await fireEvent.click(confirm)

  expect(onsave).toHaveBeenCalledTimes(1)
  expect((confirm as HTMLButtonElement).disabled).toBe(true)
  settle()
})

it('orders Cancel, the second action, then the main action, which mobile stacks bottom to top', () => {
  render(Dialog, {
    onsave: () => {},
    open: true,
    saveText: 'Tidy up',
    secondary: { onclick: () => {}, text: 'Breaks the rules' },
    title: 'Delete route',
  })
  const footer = screen.getByRole('button', { name: 'Tidy up' }).parentElement!

  expect([...footer.querySelectorAll('button')].map((button) => button.textContent?.trim())).toEqual([
    'Cancel',
    'Breaks the rules',
    'Tidy up',
  ])
  // jsdom has no layout, so the reversal that puts the main action on top is pinned by its classes.
  expect(footer.className).toMatch(/\bflex-col-reverse\b.*\bmd:flex-row\b/)
})

it('runs only the second action when it is pressed, then closes', async () => {
  const onsave = vi.fn()
  const onclick = vi.fn()
  const onOpenChange = vi.fn()
  render(Dialog, {
    onOpenChange,
    onsave,
    open: true,
    saveText: 'Tidy up',
    secondary: { onclick, text: 'Breaks the rules' },
    title: 'Delete route',
  })

  await fireEvent.click(screen.getByRole('button', { name: 'Breaks the rules' }))

  expect(onclick).toHaveBeenCalledTimes(1)
  expect(onsave).not.toHaveBeenCalled()
  expect(onOpenChange).toHaveBeenCalledWith({ open: false })
})

it('marks a destructive main action in the error colour, and only that one', () => {
  render(Dialog, { destructive: true, onsave: () => {}, open: true, saveText: 'Delete', title: 'Delete ascent' })

  expect(screen.getByRole('button', { name: 'Delete' }).className).toContain('preset-filled-error-500')
  expect(screen.getByRole('button', { name: 'Cancel' }).className).not.toContain('error')
})

it('keeps a confirm that is not destructive in the neutral colour', () => {
  render(Dialog, { onsave: () => {}, open: true, saveText: 'Save', title: 'Rename' })

  expect(screen.getByRole('button', { name: 'Save' }).className).not.toContain('error')
})

it('closes itself once the confirm resolves, when the caller does not hold `open`', async () => {
  render(Dialog, { defaultOpen: true, onsave: () => Promise.resolve(), saveText: 'Delete', title: 'Delete ascent' })

  await fireEvent.click(screen.getByRole('button', { name: 'Delete' }))

  await vi.waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
})

describe('where focus goes when it closes', () => {
  const button = (name: string) => screen.getByRole('button', { name })
  /** Open through `name` and let the dialog take the focus. `focused: false` is Safari, which does not focus a tap. */
  const openFrom = async (name: string, { focused = true } = {}) => {
    const opener = button(name)
    if (focused) opener.focus()
    await fireEvent.click(opener)
    await vi.waitFor(() => expect(document.activeElement?.closest('[data-scope="dialog"]')).not.toBeNull())
    return opener
  }

  it('moves to what surrounded a row its action removed, and reads nothing from that row', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    render(DialogFixture)
    await openFrom('Remove a')

    await fireEvent.click(button('Confirm a'))

    await vi.waitFor(() => expect(document.activeElement).toBe(screen.getByRole('region', { name: 'Rows' })))
    expect(warn.mock.calls.flat().filter((text) => String(text).includes('derived_inert'))).toEqual([])
    warn.mockRestore()
  })

  it('leaves that container as it was once focus moves on', async () => {
    render(DialogFixture)
    await openFrom('Remove a')
    await fireEvent.click(button('Confirm a'))
    const rows = screen.getByRole('region', { name: 'Rows' })
    await vi.waitFor(() => expect(document.activeElement).toBe(rows))
    expect(rows.hasAttribute('data-focus-rest')).toBe(true)
    // Another window came to the front: `blur` fires, but the page keeps its focused element.
    fireEvent.blur(rows)
    expect(rows.hasAttribute('tabindex')).toBe(true)

    button('Remove b').focus()

    expect(rows.hasAttribute('tabindex')).toBe(false)
    expect(rows.hasAttribute('data-focus-rest')).toBe(false)
  })

  it.each([
    ['its trigger', 'Remove a', true],
    ['its trigger, which the tap did not focus', 'Remove a', false],
    ['what had focus before, when its trigger did not open it', 'Leave', true],
  ])('returns to %s on Cancel', async (_, name, focused) => {
    render(DialogFixture)
    const opener = await openFrom(name, { focused })

    await fireEvent.click(button('Cancel'))

    await vi.waitFor(() => expect(document.activeElement).toBe(opener))
  })

  it('forgets its trigger once closed, for the next time something else opens it', async () => {
    render(DialogFixture)
    await openFrom('Leave by trigger')
    await fireEvent.click(button('Cancel'))
    await vi.waitFor(() => expect(document.activeElement).toBe(button('Leave by trigger')))

    const opener = await openFrom('Leave')
    await fireEvent.click(button('Cancel'))

    await vi.waitFor(() => expect(document.activeElement).toBe(opener))
  })

  it('returns to the page when it was opened from a menu that closed and no button is known for it', async () => {
    render(DialogFixture)
    const row = await openFrom('Leave from menu')
    // jsdom has no layout and focuses what is hidden, so the hidden row refuses the focus here as a browser would.
    row.focus = () => {}
    row.parentElement!.focus = () => {}

    await fireEvent.click(button('Cancel'))

    await vi.waitFor(() => expect(document.activeElement).toBe(screen.getByRole('main')))
  })

  /** Confirm with an action that runs `onconfirmed`, and wait past the moment focus would be given back. */
  const confirmWith = async (onconfirmed: () => void) => {
    render(DialogFixture, { onconfirmed })
    await openFrom('Remove a')
    await fireEvent.click(button('Confirm a'))
    await new Promise((resolve) => setTimeout(resolve, 60))
  }

  it('stays where the action itself put it', async () => {
    await confirmWith(() => button('Elsewhere').focus())

    expect(document.activeElement).toBe(button('Elsewhere'))
  })

  it('stays out of the way when the action left the page', async () => {
    const before = location.pathname
    await confirmWith(() => history.pushState(null, '', '/elsewhere'))

    expect(document.activeElement).toBe(document.body)
    history.pushState(null, '', before)
  })
})
