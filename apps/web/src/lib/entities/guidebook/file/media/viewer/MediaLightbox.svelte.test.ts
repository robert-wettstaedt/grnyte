import { page } from '$app/state'
import { sheets, wait } from '$lib/components/overlay/Modal/sheetTestEnv'
import type { MediaFile } from '$lib/entities/guidebook/file/model/dto'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/svelte'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import MediaLightboxFixture from './MediaLightbox.fixture.svelte'

vi.mock('$app/state', async () => {
  const { SvelteURL } = await import('svelte/reactivity')
  return { page: { url: new SvelteURL('http://localhost/users/1') } }
})
vi.mock('$lib/ui/navigation/navigation.svelte', () => ({
  // Going back lands later, never inside the update that closed the viewer.
  closeMedia: () => setTimeout(() => page.url.searchParams.delete('media')),
  pageMedia: () => {},
}))
vi.mock('$lib/ui/context/global.svelte', () => ({
  getGlobalState: () => ({ user: { id: 1 }, userRegions: [{ permissions: ['region.read'], regionFk: 1 }] }),
}))
vi.mock('$lib/entities/guidebook/file/write/writes', () => ({ deleteFile: vi.fn(), setFileVisibility: vi.fn() }))
vi.mock('$lib/entities/moderation/report/model/resources.svelte', () => ({
  myOpenReport: () => ({
    data: undefined,
    get phase() {
      return { empty: true, kind: page.url.searchParams.has('syncing') ? 'loading' : 'answered' }
    },
  }),
}))
vi.mock('./MediaStage.svelte', () => ({ default: () => {} }))

// The sheet's branch is a lazy chunk: loaded up front, a slow machine cannot outlast the wait for it to open.
beforeAll(() => import('$lib/components/overlay/Modal/Modal.mobile.svelte'))

beforeEach(() => {
  page.url.searchParams.delete('media')
  page.url.searchParams.delete('syncing')
})

// On the reader's own ascent, so the viewer offers its delete step.
const file = (id: string) =>
  ({ ascentCreatedBy: 1, createdAt: 0, id, path: 'a.jpg', regionFk: 1, uploader: { id: 1 } }) as unknown as MediaFile

const sheet = () => document.querySelector<HTMLElement>('.bottom-sheet')

const viewer = () => document.querySelector<HTMLElement>('[role="dialog"].text-white')

const level = (element: HTMLElement) => Number(element.style.zIndex)

const photo = (id: string) => screen.getByRole('button', { hidden: true, name: `Photo ${id}` })

const show = (id: string) => page.url.searchParams.set('media', id)

// The libraries start listening for keys and presses on timers of their own.
async function open(from: 'page' | 'sheet') {
  const view = render(MediaLightboxFixture, {
    items: [file('a'), file('b')],
    open: show,
  })
  if (from === 'sheet') {
    await fireEvent.click(screen.getByRole('button', { name: 'Open sheet' }))
    await waitFor(() => expect(sheet()).not.toBeNull())
    await wait(150)
  }
  photo('a').focus()
  await fireEvent.click(photo('a'))
  await waitFor(() => expect(viewer()?.contains(document.activeElement)).toBe(true))
  await wait(100)
  return view
}

const positioner = () => viewer()!.parentElement!

const escape = () => fireEvent.keyDown(document.activeElement!, { key: 'Escape' })

async function closeViewer() {
  await escape()
  await waitFor(() => expect(viewer()).toBeNull())
  await wait(50)
}

describe.each(['page', 'sheet'] as const)('Escape in the Share sheet of a viewer opened from the %s', (from) => {
  it('closes one layer per press, and its field can have the focus', async () => {
    await open(from)
    const below = sheets().length
    const share = screen.getByLabelText(/^Share\./)
    share.focus()
    await fireEvent.click(share)
    await waitFor(() => expect(sheets()).toHaveLength(below + 1))
    await wait(150)

    // A focus trap on the viewer would take this away.
    const field = sheets().at(-1)!.querySelector('input')!
    field.focus()
    expect(document.activeElement).toBe(field)

    await escape()
    await waitFor(() => expect(sheets()).toHaveLength(below))
    await wait(50)
    expect(viewer()).not.toBeNull()
    expect(document.activeElement).toBe(share)

    await closeViewer()
    expect(sheets()).toHaveLength(below)

    if (from === 'sheet') {
      await escape()
      await waitFor(() => expect(sheets()).toHaveLength(0))
    }
  })
})

describe('the viewer opened from a sheet', () => {
  it('is above the sheet, and its delete step above it', async () => {
    await open('sheet')
    expect(level(positioner())).toBeGreaterThan(level(sheet()!))

    await fireEvent.click(screen.getByLabelText('Delete'))
    const step = await screen.findByRole('dialog', { hidden: true, name: 'Delete media' })

    expect(level(step.parentElement!)).toBeGreaterThan(level(positioner()))
  })

  it('closes alone on Escape, and lets the sheet close on the next one', async () => {
    await open('sheet')

    await closeViewer()
    expect(sheet()).not.toBeNull()

    await escape()
    await waitFor(() => expect(sheet()).toBeNull())
  })
})

it('has no level of its own when opened from the page', async () => {
  await open('page')

  expect(positioner().style.zIndex).toBe('')
})

describe('the viewer opened from a desktop panel', () => {
  let narrow: () => void

  beforeEach(() => {
    const mobile = window.matchMedia
    const listeners = new Set<(event: Event) => void>()
    let wide = true
    narrow = () => {
      wide = false
      listeners.forEach((listener) => listener(new Event('change')))
    }
    window.matchMedia = ((query: string) => ({
      addEventListener: (_: string, listener: (event: Event) => void) => listeners.add(listener),
      get matches() {
        return wide && query.includes('min-width')
      },
      removeEventListener: (_: string, listener: (event: Event) => void) => listeners.delete(listener),
    })) as never
    // jsdom lays nothing out, and Tab skips what has no size.
    const sized = vi.spyOn(Element.prototype, 'getClientRects').mockReturnValue([{}] as never)

    return () => {
      window.matchMedia = mobile
      sized.mockRestore()
    }
  })

  async function openFromPanel({ inside = false, item = file('a') } = {}) {
    const view = render(MediaLightboxFixture, { inside, items: [item], open: show })
    await fireEvent.click(screen.getByRole('button', { name: 'Open sheet' }))
    await screen.findByRole('dialog', { name: 'Sheet' })
    await wait(50)
    photo('a').focus()
    await fireEvent.click(photo('a'))
    await waitFor(() => expect(viewer()).not.toBeNull())
    await wait(100)
    return view
  }

  // As a link in the viewer does, before the new page is there.
  async function closePanel() {
    await fireEvent.click(screen.getByRole('button', { hidden: true, name: 'Open sheet' }))
    await waitFor(() => expect(screen.queryByRole('dialog', { hidden: true, name: 'Sheet' })).toBeNull())
    await wait(50)
  }

  const openShare = async () => {
    await fireEvent.click(screen.getByLabelText(/^Share\./))
    const share = screen.getByText('Share photo').closest<HTMLElement>('[role="dialog"]')!
    await waitFor(() => expect(share.dataset.state).toBe('open'))
    await wait(50)
    return share
  }

  const openStep = async () => {
    await fireEvent.click(screen.getByLabelText('Delete'))
    const step = await screen.findByRole('dialog', { hidden: true, name: 'Delete media' })
    await wait(100)
    return step
  }

  async function expectTabToWrap(dialog: HTMLElement) {
    const buttons = within(dialog).getAllByRole('button', { hidden: true })
    buttons.at(-1)!.focus()
    await fireEvent.keyDown(document.activeElement!, { key: 'Tab' })
    expect(document.activeElement).toBe(buttons[0])
  }

  // What opens from the viewer there (Share, tooltips) has a fixed level just above its usual one.
  it('has no level of its own', async () => {
    await openFromPanel()

    expect(sheet()).toBeNull()
    expect(positioner().style.zIndex).toBe('')
  })

  it('has the focus, and keeps Tab inside', async () => {
    await openFromPanel()
    expect(viewer()!.contains(document.activeElement)).toBe(true)

    await expectTabToWrap(viewer()!)
  })

  it('passes Tab over the Report link until the own reports have answered', async () => {
    page.url.searchParams.set('syncing', '')
    await openFromPanel({ item: { ...file('a'), ascentCreatedBy: null, uploader: { id: 2 } } as unknown as MediaFile })
    const report = viewer()!.querySelector<HTMLElement>('a[href*="/report/"]')!

    await expectTabToWrap(viewer()!)

    page.url.searchParams.delete('syncing')
    await waitFor(() => expect(report.style.visibility).toBe(''))
    expect(report.tabIndex).toBe(0)
  })

  it('leaves Share open when its switch is pressed', async () => {
    await openFromPanel()
    const share = await openShare()

    const toggle = within(share).getByRole('checkbox', { hidden: true })
    toggle.focus()
    await fireEvent.click(toggle)
    await wait(50)

    expect(share.dataset.state).toBe('open')
    expect(share.contains(document.activeElement)).toBe(true)
  })

  it('keeps Tab in its delete step', async () => {
    await openFromPanel()
    await expectTabToWrap(await openStep())
  })

  it('gives focus back to the photo', async () => {
    await openFromPanel()

    await closeViewer()

    expect(document.activeElement).toBe(photo('a'))
  })

  // The file syncs out before the step has closed, so both go at once.
  it('leaves the panel usable when its file is deleted', async () => {
    const { rerender } = await openFromPanel()
    await openStep()

    await rerender({ items: [file('b')] })
    page.url.searchParams.delete('media')
    await wait(100)

    expect(viewer()).toBeNull()
    expect(screen.getByRole('dialog', { name: 'Sheet' }).contains(document.activeElement)).toBe(true)
  })

  // The library would close the viewer with the panel, and its going back cancels the link.
  it('stays when a link closes the panel under it, and can still be closed', async () => {
    await openFromPanel()

    await closePanel()
    expect(viewer()).not.toBeNull()

    await closeViewer()
    expect(document.querySelectorAll('[data-aria-hidden]')).toHaveLength(0)
  })

  // The library's own way to close it there makes Svelte throw.
  it('loses its popover when a link closes the panel under it', async () => {
    await openFromPanel()
    const share = await openShare()

    await closePanel()

    expect(share.dataset.state).not.toBe('open')
    expect(viewer()).not.toBeNull()
  })

  // The panel comes back as a phone sheet, which would cover the viewer.
  it('goes with the panel when the window gets narrow', async () => {
    await openFromPanel()

    narrow()
    await waitFor(() => expect(sheet()).not.toBeNull())
    await waitFor(() => expect(viewer()).toBeNull())
    expect(page.url.searchParams.has('media')).toBe(false)
  })

  // The panel goes with the desktop layout, and a viewer rendered in it goes at the same moment.
  it('leaves nothing hidden when it is rendered in the panel and the window gets narrow', async () => {
    await openFromPanel({ inside: true })

    narrow()
    await waitFor(() => expect(sheet()).not.toBeNull())
    await wait(100)
    await closeViewer()

    expect(document.querySelectorAll('[data-aria-hidden]')).toHaveLength(0)
  })
})

it('gives focus back to the photo on a page that was opened on an unknown one', async () => {
  show('gone')
  await open('page')

  await closeViewer()

  expect(document.activeElement).toBe(photo('a'))
})

describe.each(['page', 'sheet'] as const)('closing the viewer opened from the %s', (from) => {
  it('gives focus back to the photo', async () => {
    await open(from)

    await closeViewer()

    expect(document.activeElement).toBe(photo('a'))
  })

  // A delete syncs the file out, and only then does the viewer go back in history, which drops focus.
  it('gives focus to what is around a photo that is gone', async () => {
    const { rerender } = await open(from)
    const around = photo('a').parentElement

    await rerender({ items: [file('b')] })
    await wait(50)
    ;(document.activeElement as HTMLElement).blur()
    page.url.searchParams.delete('media')
    await wait(50)

    expect(document.activeElement).toBe(around)
  })
})

// Deleted on another device: the viewer goes, `?media` stays.
it('gives focus back when the photo goes, and to the next photo opened after it', async () => {
  const { rerender } = await open('page')
  const around = photo('a').parentElement

  await rerender({ items: [file('b')] })
  await wait(50)
  expect(document.activeElement).toBe(around)

  photo('b').focus()
  await fireEvent.click(photo('b'))
  await waitFor(() => expect(viewer()?.contains(document.activeElement)).toBe(true))
  await wait(100)
  await closeViewer()
  expect(document.activeElement).toBe(photo('b'))
})
