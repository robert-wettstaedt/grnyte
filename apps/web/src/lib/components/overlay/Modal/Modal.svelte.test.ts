import './sheetTestEnv'
import { fireEvent, render, screen, waitFor } from '@testing-library/svelte'
import { beforeAll, describe, expect, it } from 'vitest'
import ModalFixture from './Modal.fixture.svelte'

// The sheet's branch is a lazy chunk: loaded up front, a slow machine cannot outlast the wait for it to open.
beforeAll(() => import('./Modal.mobile.svelte'))

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

const sheets = () => [...document.querySelectorAll<HTMLElement>('.bottom-sheet')]

const button = (name: string) => screen.getByRole('button', { hidden: true, name })

// The library only starts listening for outside clicks 100ms after it opens.
async function openSheet(name: 'nested' | 'plain' | 'sheet') {
  const before = sheets().length
  await fireEvent.click(button(`Open ${name}`))
  await waitFor(() => expect(sheets()).toHaveLength(before + 1))
  await wait(150)
}

const step = (name: string) => screen.queryByRole('dialog', { name: `Step ${name}` })

// The dialog library starts listening for presses outside on a timer of its own.
async function openStep(name: string) {
  await fireEvent.click(button(`Delete ${name}`))
  await waitFor(() => expect(step(name)).not.toBeNull())
  await wait(100)
  return step(name)!
}

const press = async (element: Element) => {
  await fireEvent.pointerDown(element)
  await fireEvent.click(element)
}

const backdrop = () => document.querySelector<HTMLElement>('[data-part="backdrop"][data-state="open"]')!

const escape = () => fireEvent.keyDown(document.activeElement!, { key: 'Escape' })

describe('a confirm step in a sheet', () => {
  it.each([
    ['Cancel', () => press(screen.getByRole('button', { name: 'Cancel' }))],
    ['the main action', () => press(screen.getByRole('button', { name: 'Confirm sheet' }))],
    ['a press beside the card', () => press(backdrop())],
    ['Escape', escape],
  ])('closes alone on %s', async (_, close) => {
    render(ModalFixture)
    await openSheet('sheet')
    await openStep('sheet')

    await close()

    await waitFor(() => expect(step('sheet')).toBeNull())
    await wait(50)
    expect(sheets()).toHaveLength(1)
  })

  // The page has no pointer events under a dialog, but a sheet does: a press would go through to its rows.
  it('catches presses beside the card', async () => {
    render(ModalFixture)
    await openSheet('sheet')
    await openStep('sheet')

    // jsdom has neither the stylesheet nor hit testing, so this is pinned by the class.
    expect(backdrop().className).toContain('pointer-events-auto')
  })

  it('stays open with its sheet on a press on its text', async () => {
    render(ModalFixture)
    await openSheet('sheet')
    await openStep('sheet')

    await press(screen.getByText('Sure about sheet?'))
    await wait(50)

    expect(step('sheet')).not.toBeNull()
    expect(sheets()).toHaveLength(1)
  })

  it('lets its sheet close on Escape again once it is gone', async () => {
    render(ModalFixture)
    await openSheet('sheet')
    await openStep('sheet')
    await escape()
    await waitFor(() => expect(step('sheet')).toBeNull())
    await wait(50)
    expect(sheets()).toHaveLength(1)

    await escape()

    await waitFor(() => expect(sheets()).toHaveLength(0))
  })
})

describe('a confirm step out on the page', () => {
  it('closes on a press beside the card', async () => {
    render(ModalFixture)
    await openStep('page')

    await press(document.body)

    await waitFor(() => expect(step('page')).toBeNull())
  })

  // The media viewer's: the library keeps it open there, as the viewer behind it takes the same press.
  it('stays open on one when it is not modal', async () => {
    render(ModalFixture)
    await openStep('free')

    await press(document.body)
    await wait(50)

    expect(step('free')).not.toBeNull()
  })
})

describe('where a confirm step stacks', () => {
  const level = (element: HTMLElement) => Number(element.style.zIndex)

  // The scrim goes with the card: at a lower level it would leave the sheet sharp behind it.
  const levels = (card: HTMLElement) => {
    return [level(card.parentElement!), level(backdrop())]
  }

  it('is above the sheet it is in', async () => {
    render(ModalFixture)
    await openSheet('sheet')

    const [card, scrim] = levels(await openStep('sheet'))

    expect(card).toBeGreaterThan(level(sheets()[0]))
    expect(scrim).toBe(card)
  })

  it('is above both sheets when one is opened from the other', async () => {
    render(ModalFixture)
    await openSheet('sheet')
    await openSheet('nested')

    const [card, scrim] = levels(await openStep('nested'))

    expect(card).toBeGreaterThan(Math.max(...sheets().map(level)))
    expect(scrim).toBe(card)
  })

  it('has no level of its own out on the page', async () => {
    render(ModalFixture)

    const card = await openStep('page')

    expect(card.parentElement!.style.zIndex).toBe('')
  })
})

it('puts a sheet without a scrim above the sheet it is in', async () => {
  render(ModalFixture)
  await openSheet('sheet')
  await openSheet('plain')

  const [below, above] = sheets().map((sheet) => Number(sheet.style.zIndex))

  expect(above).toBeGreaterThan(below)
})
