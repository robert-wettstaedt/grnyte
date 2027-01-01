import { expect, it } from 'vitest'
import type { PageFieldProps } from '../page/page'
import type { TextFieldProps } from '../text/field'
import { heldOf, type Held } from './fieldProps'

it('waits exactly while there is nothing to read from', () => {
  expect(heldOf({ name: 'Karma' }, ({ name }) => name)).toEqual({ value: 'Karma' })
  expect(heldOf({ year: undefined }, ({ year }) => year)).toEqual({ value: undefined })
  expect(heldOf<{ name: string }, string>(undefined, ({ name }) => name)).toEqual({ waiting: true })
})

it('ties a missing value to waiting, also in the props made from it', () => {
  const field = { label: 'Name', name: 'name' }
  const text = { ...field, onChangeText: () => undefined }
  const page = { ...field, onOpen: () => undefined }
  // @ts-expect-error -- neither a value nor waiting
  const nothing: Held<string> = {}
  // @ts-expect-error -- a value is there, so nothing waits
  const both: Held<string> = { value: '', waiting: true }
  // @ts-expect-error -- neither a value nor waiting
  const noText: TextFieldProps = text
  // @ts-expect-error -- neither a value nor waiting
  const noPage: PageFieldProps = page
  const waiting: [Held<undefined>, TextFieldProps, PageFieldProps] = [
    { waiting: true },
    { ...text, waiting: true },
    { ...page, waiting: true },
  ]
  expect([nothing, both, noText, noPage, ...waiting]).toHaveLength(7)
})
