import { expect, it } from 'vitest'
import { message } from '../../auth/message'
import { m } from '../../paraglide/messages'
import { refusalOf } from './saved'

it('words a catalogue key and keeps the field it names', () => {
  const refusal = refusalOf({ field: 'name', message: 'areas_notFound', status: 'refused' })

  expect(refusal).toEqual({ code: 'refused', field: 'name', message: m.areas_notFound() })
})

it('words a key that the server wrapped with its values', () => {
  const sent = JSON.stringify({ message: 'areas_notFound', params: {} })

  expect(refusalOf({ message: sent, status: 'refused' })).toEqual({
    code: 'refused',
    field: undefined,
    message: m.areas_notFound(),
  })
})

it('says the server failed when the refusal has no message', () => {
  const refusal = refusalOf({ status: 'refused' })

  expect(refusal).toEqual({ code: 'error_server_title' })
  expect(message(refusal)).toBe(m.error_server_title())
})

it('says the server failed for a text the app server did not write, and drops its field', () => {
  expect(refusalOf({ field: 'name', message: 'Error: 429', status: 'refused' })).toEqual({ code: 'error_server_title' })
  expect(refusalOf({ message: '429', status: 'refused' })).toEqual({ code: 'error_server_title' })
})

it('says there is no connection', () => {
  const refusal = refusalOf({ status: 'offline' })

  expect(refusal).toEqual({ code: 'error_offline_title' })
  expect(message(refusal)).toBe(m.error_offline_title())
})
