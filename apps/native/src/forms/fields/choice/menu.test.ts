import { expect, test } from 'vitest'
import { withNone } from './menu'

const options = [{ label: 'Flash', value: 'flash' }] as const
const field = { label: 'Type', name: 'type', onChange: () => undefined, options, value: undefined }

test('a required field offers its empty option only until something is chosen', () => {
  expect(withNone(field, 'Choose')).toEqual([{ label: 'Choose', value: '' }, ...options])
  expect(withNone({ ...field, value: 'flash' }, 'Choose')).toEqual(options)
})

test('an optional field always offers it, by the name the form gives it', () => {
  const optional = { ...field, optional: true, value: 'flash' as const }
  expect(withNone({ ...optional, none: 'No type' }, 'Choose')[0]).toEqual({ label: 'No type', value: '' })
  expect(withNone(optional, 'Choose')[0]).toEqual({ label: 'Choose', value: '' })
})
