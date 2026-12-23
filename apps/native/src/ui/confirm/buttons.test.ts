import { expect, it, vi } from 'vitest'
import { confirmButtons } from './buttons'

const anchor = { current: null }
const press = (buttons: ReturnType<typeof confirmButtons>, text: string) =>
  buttons.find((button) => button.text === text)?.onPress()

it('puts Cancel first, so that each system places it, and answers nothing for it', () => {
  const answer = vi.fn()
  const buttons = confirmButtons({ action: 'Delete', destructive: true, title: 'Delete route?' }, answer)
  expect(buttons.map(({ style, text }) => [text, style])).toEqual([
    ['Cancel', 'cancel'],
    ['Delete', 'destructive'],
  ])
  press(buttons, 'Cancel')
  press(buttons, 'Delete')
  expect(answer.mock.calls).toEqual([[undefined], ['action']])
})

it('gives a message that asks nothing only its own button', () => {
  const buttons = confirmButtons({ action: 'OK', alone: true, title: 'No connection.' }, vi.fn())
  expect(buttons.map(({ text }) => text)).toEqual(['OK'])
})

it('leaves an action that destroys nothing plain', () => {
  const buttons = confirmButtons({ action: 'Publish', title: 'Publish?' }, vi.fn())
  expect(buttons[1]).toMatchObject({ style: 'default', text: 'Publish' })
})

it('marks a second action that destroys something', () => {
  const second = { anchor, destructive: true, label: 'Delete only the route' }
  expect(confirmButtons({ action: 'Move', second, title: 'Delete?' }, vi.fn())[1]).toMatchObject({
    style: 'destructive',
  })
})

it('offers a second action before the main one, with its own style and answer', () => {
  const answer = vi.fn()
  const buttons = confirmButtons(
    { action: 'Delete all', destructive: true, second: { anchor, label: 'Keep ascents' }, title: 'Delete?' },
    answer,
  )
  expect(buttons.map(({ style, text }) => [text, style])).toEqual([
    ['Cancel', 'cancel'],
    ['Keep ascents', 'default'],
    ['Delete all', 'destructive'],
  ])
  press(buttons, 'Keep ascents')
  expect(answer.mock.calls).toEqual([['second']])
})
