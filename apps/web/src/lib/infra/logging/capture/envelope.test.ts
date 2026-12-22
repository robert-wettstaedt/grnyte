import { describe, expect, it } from 'vitest'
import { errorEnvelope } from './envelope'

const context = { release: 'r1', url: 'https://grnyte.rocks/routes/12', userAgent: 'UA' }

/** The event of an envelope, after checking the two lines the format puts before it. */
function eventOf(envelope: string) {
  const [header, item, payload, ...rest] = envelope.split('\n')
  expect(rest).toEqual([])
  expect(JSON.parse(item)).toEqual({ type: 'event' })
  const event = JSON.parse(payload)
  expect(JSON.parse(header).event_id).toBe(event.event_id)
  expect(event.event_id).toMatch(/^[0-9a-f]{32}$/)
  return event
}

const withStack = (error: Error, stack: string) => Object.assign(error, { stack })

describe('errorEnvelope', () => {
  it('sends the type, message, release, page and user agent of an error', () => {
    const event = eventOf(errorEnvelope(new TypeError('x is not a function'), undefined, context))

    expect(event.exception.values).toHaveLength(1)
    expect(event.exception.values[0]).toMatchObject({ type: 'TypeError', value: 'x is not a function' })
    expect(event).toMatchObject({
      platform: 'javascript',
      release: 'r1',
      request: { headers: { 'User-Agent': 'UA' }, url: 'https://grnyte.rocks/routes/12' },
    })
    expect(event.tags).toBeUndefined()
  })

  it('reads a V8 stack into frames, oldest call first', () => {
    const error = withStack(
      new Error('boom'),
      'Error: boom\n    at inner (https://grnyte.rocks/a.js:2:7)\n    at https://grnyte.rocks/b.js:9:1\n    at async outer (https://grnyte.rocks/a.js:1:3)',
    )

    expect(eventOf(errorEnvelope(error, undefined, context)).exception.values[0].stacktrace.frames).toEqual([
      { colno: 3, filename: 'https://grnyte.rocks/a.js', function: 'async outer', lineno: 1 },
      { colno: 1, filename: 'https://grnyte.rocks/b.js', lineno: 9 },
      { colno: 7, filename: 'https://grnyte.rocks/a.js', function: 'inner', lineno: 2 },
    ])
  })

  it('reads a Safari or Firefox stack, which has no "at"', () => {
    const error = withStack(new Error('boom'), 'inner@https://grnyte.rocks/a.js:2:7\n@https://grnyte.rocks/b.js:9:1')

    expect(eventOf(errorEnvelope(error, undefined, context)).exception.values[0].stacktrace.frames).toEqual([
      { colno: 1, filename: 'https://grnyte.rocks/b.js', lineno: 9 },
      { colno: 7, filename: 'https://grnyte.rocks/a.js', function: 'inner', lineno: 2 },
    ])
  })

  it('lists a cause before the error it caused, with a driver code in its message', () => {
    const cause = Object.assign(new Error('socket closed'), { code: 'CONNECTION_CLOSED' })
    const values = eventOf(errorEnvelope(new Error('save failed', { cause }), undefined, context)).exception.values

    expect(values.map((value: { value: string }) => value.value)).toEqual([
      'code: CONNECTION_CLOSED\nsocket closed',
      'save failed',
    ])
  })

  it('ends a cyclic cause chain', () => {
    const error: Error = new Error('loop')
    error.cause = error

    expect(eventOf(errorEnvelope(error, undefined, context)).exception.values.length).toBeLessThan(10)
  })

  it('sends a thrown non-error as a message, by its shape and never its contents', () => {
    const event = eventOf(errorEnvelope({ password: 'hunter2' }, 'sw', context))

    expect(event.exception).toBeUndefined()
    expect(event.message).toBe('Object thrown with keys: password')
    expect(event.tags).toEqual({ scope: 'sw' })
  })
})
