import { formError } from '#forms/formError'
import { expect, it } from 'vitest'

// Devices store these payloads with a refusal, so their text may not change.
it('writes the key alone, or with its parameters, as the text a refusal is stored under', () => {
  expect(formError('error_server_title')).toBe('{"message":"error_server_title"}')
  expect(formError('form_charsMax', { count: 5000 })).toBe('{"message":"form_charsMax","params":{"count":5000}}')
})
