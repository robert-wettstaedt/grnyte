import { normalizePassword, passwordSchema, usernameSchema } from '#forms/account'
import { formError } from '#forms/formError'
import { describe, expect, it } from 'vitest'

const refusals = (schema: typeof passwordSchema | typeof usernameSchema, value: string) =>
  schema.safeParse(value).error?.issues.map((issue) => issue.message)

describe('usernameSchema', () => {
  it.each(['abc', 'a'.repeat(39), '9-_', '  trimmed  '])('takes %j', (name) => {
    expect(usernameSchema.parse(name)).toBe(name.trim())
  })

  it('names the broken rule', () => {
    expect(refusals(usernameSchema, 'ab')).toEqual([formError('form_charsMin', { count: 3 })])
    expect(refusals(usernameSchema, 'a'.repeat(40))).toEqual([formError('form_charsMax', { count: 39 })])
    expect(refusals(usernameSchema, '_abc')).toEqual([formError('auth_usernameInvalid')])
    expect(refusals(usernameSchema, 'a b c')).toEqual([formError('auth_usernameInvalid')])
  })
})

describe('passwordSchema', () => {
  it('counts characters after composing them', () => {
    const decomposed = 'e\u0301'
    expect(passwordSchema.parse(decomposed.repeat(8))).toBe('\u00e9'.repeat(8))
    expect(refusals(passwordSchema, decomposed.repeat(7))).toEqual([formError('auth_passwordTooShort')])
    expect(normalizePassword(decomposed)).toBe('\u00e9')
  })

  it('refuses a space around it, and more than 72 bytes', () => {
    expect(refusals(passwordSchema, ' spaced-out')).toEqual([formError('auth_passwordSpaces')])
    expect(passwordSchema.parse('\u00e9'.repeat(36))).toHaveLength(36)
    expect(refusals(passwordSchema, `${'\u00e9'.repeat(36)}x`)).toEqual([formError('auth_passwordTooLong')])
  })
})
