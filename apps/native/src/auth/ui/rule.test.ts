import { passwordSchema, usernameSchema } from '@grnyte/shared/forms/account'
import { expect, test } from 'vitest'
import { message } from '../message'
import { rule } from './rule'

test('a broken rule is a refusal at its field, with the message the web shows', () => {
  const broken = rule(usernameSchema, 'username')('ab')
  expect(broken).toEqual({ code: 'form_charsMin', field: 'username', params: { count: 3 } })
  expect(message(broken!)).toBe('Must be at least 3 characters')
  expect(rule(passwordSchema, 'password')('short')?.code).toBe('auth_passwordTooShort')
})

test('a value that keeps the rules is not refused', () => {
  expect(rule(usernameSchema, 'username')('ada')).toBeUndefined()
  expect(rule(passwordSchema, 'password')('long enough')).toBeUndefined()
})
