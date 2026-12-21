import '$lib/components/forms/core/screen.fixture'
import { createFormStore } from '$lib/components/forms/core/store.svelte'
import { ascentActionSchema } from '@grnyte/shared/entities/logbook/ascent/schema'
import { localIsoDay } from '@grnyte/shared/i18n/relativeTime'
import { fireEvent, render, screen } from '@testing-library/svelte'
import type { ComponentProps } from 'svelte'
import { beforeEach, expect, it, vi } from 'vitest'
import AscentFormFields from './AscentFormFields.svelte'

const units = vi.hoisted(() => ({ imperial: false }))
vi.mock('$lib/ui/i18n/units.svelte', async (original) => {
  const { temperatureField } = await import('@grnyte/shared/i18n/units')
  return { ...(await original<object>()), temperatureField: () => temperatureField('en', units.imperial) }
})
vi.mock('../model/resources.svelte', () => ({ routeAscentList: () => ({ data: [], phase: { kind: 'answered' } }) }))
// fallow-ignore-next-line code-duplication -- vi.mock is hoisted per file: each form test declares its own
vi.mock('$lib/components/shell/page/Breadcrumb.svelte', () => ({ CRUMB_LINK: '', default: () => {} }))
vi.mock('$lib/components/display/text/MarkdownEditor/MarkdownEditor.svelte', () => ({ default: () => {} }))
vi.mock('$lib/entities/guidebook/file/media/gallery/MediaGrid.svelte', () => ({ default: () => {} }))
vi.mock('$lib/entities/guidebook/file/upload/dropzone/MediaDropZone.svelte', () => ({ default: () => {} }))
vi.mock('$lib/ui/context/global.svelte', () => ({
  getGlobalState: () => ({ grades: [], gradingScale: 'FB', regions: [], user: { id: 7 }, userRegions: [] }),
}))

type Props = ComponentProps<typeof AscentFormFields>
const SOURCE = 'Filled in from the current CondiCaster forecast.'
const today = localIsoDay(new Date())

/** The form as its page opens it, with what the page's seed put into the store. */
function open(prefill?: Props['prefill'], seed: Record<string, unknown> = {}) {
  const form = createFormStore(ascentActionSchema) as Props['form']
  form.fields.set(seed as never)
  render(AscentFormFields, {
    block: { areas: [], id: 3, name: 'Boulder 23', regionFk: 2 } as unknown as Props['block'],
    form,
    prefill,
    route: { blockFk: 3, id: 4, name: 'Karma', regionFk: 2 } as unknown as Props['route'],
  })
  return form
}
const input = (label: RegExp) => screen.queryByLabelText<HTMLInputElement>(label)?.value
const shown = () => ({ humidity: input(/^Humidity \(/), temperature: input(/^Temperature \(/) })
const press = (name: RegExp | string) => fireEvent.click(screen.getByRole('button', { name }))

beforeEach(() => {
  units.imperial = false
})

it('opens a new ascent dated today on 8 and 62 for 8.4 degrees and 62 percent', () => {
  const form = open({ humidity: 62, temperature: 8.4 })
  expect(shown()).toEqual({ humidity: '62', temperature: '8' })
  expect(form.fields.value()).toMatchObject({ dateTime: today, humidity: '62', temperature: '8' })
  expect(screen.getByText(SOURCE)).toBeTruthy()
})

it('changes nothing without a forecast', () => {
  const form = open()
  expect(shown()).toEqual({ humidity: undefined, temperature: undefined })
  expect(form.fields.value()).toMatchObject({ humidity: '', temperature: '' })
})

it('leaves empty what the picker does not take', () => {
  open({ humidity: 70, temperature: -12 })
  expect(shown()).toEqual({ humidity: '70', temperature: '' })
})

it('stays closed for a forecast that fills in nothing, and does not name it', async () => {
  open({ humidity: null, temperature: -12 })
  expect(shown()).toEqual({ humidity: undefined, temperature: undefined })
  await press(/^Conditions/)
  expect(shown()).toEqual({ humidity: '', temperature: '' })
  expect(screen.queryByText(SOURCE)).toBeNull()
})

it('fills in a Fahrenheit field in Fahrenheit and saves Celsius', () => {
  units.imperial = true
  const form = open({ humidity: null, temperature: 8.4 })
  expect(shown().temperature).toBe('46')
  expect(form.fields.value()).toMatchObject({ temperature: '8' })
})

it('writes just below zero as 0', () => {
  open({ humidity: null, temperature: -0.4 })
  expect(shown().temperature).toBe('0')
  expect(screen.queryByText('-0°C')).toBeNull()
})

it('fills in nothing for another day', () => {
  open({ humidity: 62, temperature: 8.4 }, { dateTime: '2026-10-01' })
  expect(shown()).toEqual({ humidity: undefined, temperature: undefined })
})

it.each([
  [{ temperature: '8' }, { humidity: '', temperature: '8' }],
  [{ humidity: '62' }, { humidity: '62', temperature: '' }],
])('keeps %o, which the form was opened with', async (seed, kept) => {
  open({ humidity: 62, temperature: 8.4 }, seed)
  expect(shown()).toEqual({ humidity: '62', temperature: '8' })
  await press('Yesterday')
  expect(shown()).toEqual(kept)
})

it('takes the values and the line back when the date leaves today, and does not fill them in again', async () => {
  const form = open({ humidity: 62, temperature: 8.4 })
  await press('Yesterday')
  expect(shown()).toEqual({ humidity: '', temperature: '' })
  expect(form.fields.value()).toMatchObject({ humidity: '', temperature: '' })
  expect(screen.queryByText(SOURCE)).toBeNull()

  await press('Today')
  expect(shown()).toEqual({ humidity: '', temperature: '' })
})

it("keeps a value the member changed, also when it is the forecast's again", async () => {
  open({ humidity: 62, temperature: 8.4 })
  const temperature = screen.getByLabelText<HTMLInputElement>(/^Temperature \(/)
  await fireEvent.input(temperature, { target: { value: '12' } })
  await fireEvent.input(temperature, { target: { value: '8' } })
  await press('Yesterday')
  expect(shown()).toEqual({ humidity: '', temperature: '8' })
})

it('does not take a tab through a field for a change', async () => {
  units.imperial = true
  open({ humidity: 62, temperature: 8.4 })
  for (const field of [/^Temperature \(/, /^Humidity \(/]) await fireEvent.blur(screen.getByLabelText(field))
  await press('Yesterday')
  expect(shown()).toEqual({ humidity: '', temperature: '' })
})
