import { expect, test } from 'vitest'
import { caughtUp, reported, START } from './follow'

const typed = (...texts: string[]) => texts.reduce((seen, text) => reported(seen, text, ''), START(''))

test('a text the field reported is never written back', () => {
  expect(caughtUp(typed('m', 'mo'), 'mo').write).toBe(false)
})

test('a search text that lags behind the typing writes nothing over it', () => {
  const state = typed('m', 'mo', 'mos')
  const behind = caughtUp(state, 'm')
  expect(behind.write).toBe(false)
  expect(caughtUp(behind.state, 'mo').write).toBe(false)
  expect(caughtUp(behind.state, 'mos').write).toBe(false)
})

test('a text the caller sets itself goes into the field', () => {
  const { state } = caughtUp(typed('m', 'mo'), 'mo')
  expect(caughtUp(state, '').write).toBe(true)
  expect(caughtUp(state, 'moss wall').write).toBe(true)
})

test('an emptied search is written even if the field was empty once before', () => {
  const { state } = caughtUp(typed('m', '', 'mo'), 'mo')
  expect(caughtUp(state, '').write).toBe(true)
})

test('an emptied search is written after the field was emptied and typed in again while the caller held that text', () => {
  const held = caughtUp(typed('m'), 'm').state
  const again = reported(reported(held, '', 'm'), 'm', 'm')
  expect(caughtUp(again, '').write).toBe(true)
})

test('a caller that answers every key late and in order writes nothing, also when a text comes twice', () => {
  let state = typed('m', 'mo', 'm')
  for (const query of ['m', 'mo', 'm']) {
    const answer = caughtUp(state, query)
    expect(answer.write).toBe(false)
    state = answer.state
  }
})

test('after a write the field holds that text', () => {
  const { state } = caughtUp(caughtUp(typed('mo'), 'mo').state, '')
  expect(caughtUp(state, '').write).toBe(false)
})

test('the text it starts with is there', () => {
  expect(caughtUp(START('moss'), 'moss').write).toBe(false)
})
