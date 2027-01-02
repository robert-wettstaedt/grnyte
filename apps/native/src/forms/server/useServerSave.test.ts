// @vitest-environment jsdom
import type { Conflict } from '@grnyte/shared/queue/queue'
import { act, createElement, useLayoutEffect } from 'react'
// @ts-expect-error -- its types are not installed, and only the tests of hooks need it
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { Refusal } from '../../auth/api'
import { m } from '../../paraglide/messages'
import type { Written } from '../../sync/write/direct'
import { useServerSave } from './useServerSave'

const app = vi.hoisted(() => ({
  accountOpen: true,
  dialogs: [] as { title: string }[],
  finished: [] as unknown[],
  guarded: false,
  toasts: [] as { title: string }[],
  vibrations: 0,
}))
vi.mock('../../sync/collections', () => ({ useSignedIn: () => ({ isOpen: () => app.accountOpen }) }))
vi.mock('../../feedback/haptics', () => ({ saveFailed: () => void app.vibrations++ }))
vi.mock('../../ui/toast/toaster', () => ({ toaster: { create: (toast: { title: string }) => app.toasts.push(toast) } }))
vi.mock('../../ui/confirm/confirm', () => ({ notify: (notice: { title: string }) => void app.dialogs.push(notice) }))
vi.mock('../useLeaveGuard', () => ({
  useLeaveGuard: (changed: boolean) => {
    app.guarded = changed
    return { cancel: () => undefined, finish: (to?: unknown) => void app.finished.push(to ?? null) }
  },
}))

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  Object.assign(app, { accountOpen: true, dialogs: [], finished: [], guarded: false, toasts: [], vibrations: 0 })
})
afterEach(() => void vi.unstubAllGlobals())

type Answer = Refusal | undefined | Written<{ id: number }>

/** A form whose write is out until `answer` is called. */
function start({ conflicts = true } = {}) {
  let form!: ReturnType<typeof useServerSave<{ id: number }>>
  let settle!: (answer: Answer) => void
  let fail!: (reason: Error) => void
  const saved: number[] = []
  const shown: (readonly Conflict[])[] = []
  function Form() {
    const now = useServerSave<{ id: number }>({
      changed: true,
      onConflicts: conflicts ? (list) => void shown.push(list) : undefined,
      onSaved: (data, finish) => {
        saved.push(data.id)
        finish('/areas/7')
      },
      save: () =>
        new Promise<Answer>((resolve, reject) => {
          settle = resolve
          fail = reject
        }),
    })
    useLayoutEffect(() => void (form = now))
    return null
  }
  const root = createRoot(document.createElement('div'))
  act(() => root.render(createElement(Form)))
  return {
    answer: (answer: Answer) => act(async () => settle(answer)),
    fail: () => act(async () => fail(new Error('upload failed'))),
    form: () => form,
    leave: () => act(() => root.unmount()),
    press: () => act(() => void form.submit()),
    saved,
    shown,
  }
}

const SAVED: Answer = { data: { id: 7 }, status: 'saved' }
const REFUSED: Answer = { field: 'name', message: 'areas_notFound', status: 'refused' }
const CONFLICT: Conflict = { at: null, by: null, field: 'name' }

it('is busy while the write is out, and guards the way out', async () => {
  const form = start()
  expect(form.form().busy).toBe(false)

  form.press()

  expect(form.form().busy).toBe(true)
  expect(app.guarded).toBe(true)
  await form.answer(SAVED)
  expect(form.form().busy).toBe(false)
})

it('hands the server’s data to the form, which closes itself, and tells the save by a toast', async () => {
  const form = start()
  form.press()

  await form.answer(SAVED)

  expect(form.saved).toEqual([7])
  expect(app.finished).toEqual(['/areas/7'])
  expect(app.toasts).toEqual([{ title: m.common_saved(), type: 'success' }])
  expect(form.form().refusal).toBeUndefined()
})

it('answers a refusal for the field it names', async () => {
  const form = start()
  form.press()

  await form.answer(REFUSED)

  expect(form.form().refusal).toEqual({ code: 'refused', field: 'name', message: m.areas_notFound() })
  expect(form.saved).toEqual([])
  expect(app.dialogs).toEqual([])
})

it('answers that there is no connection', async () => {
  const form = start()
  form.press()

  await form.answer({ status: 'offline' })

  expect(form.form().refusal).toEqual({ code: 'error_offline_title' })
})

it('answers a refusal of the form’s own check as it is, and nothing when there was nothing to save', async () => {
  const form = start()
  form.press()
  await form.answer({ code: 'areas_notFound' })
  expect(form.form().refusal).toEqual({ code: 'areas_notFound' })

  form.press()
  await form.answer(undefined)

  expect(form.form().refusal).toBeUndefined()
  expect(form.saved).toEqual([])
})

it('hands conflicts to the form in place of the refusal', async () => {
  const form = start()
  form.press()

  await form.answer({ ...REFUSED, conflicts: [CONFLICT] })

  expect(form.shown).toEqual([[CONFLICT]])
  expect(app.vibrations).toBe(1)
  expect(form.form().refusal).toBeUndefined()
})

it('answers the refusal of a form that shows no conflicts', async () => {
  const form = start({ conflicts: false })
  form.press()

  await form.answer({ ...REFUSED, conflicts: [CONFLICT] })

  expect(form.form().refusal).toMatchObject({ code: 'refused', field: 'name' })
  expect(app.vibrations).toBe(0)
})

it('tells a refusal by a dialog once the form was left', async () => {
  const form = start()
  form.press()
  form.leave()

  await form.answer({ ...REFUSED, conflicts: [CONFLICT] })

  expect(app.dialogs).toEqual([{ action: m.common_ok(), title: m.areas_notFound() }])
  expect(form.shown).toEqual([])
})

it('tells a refusal of the form’s own step, and a step that threw, by a dialog once the form was left', async () => {
  const refused = start()
  refused.press()
  refused.leave()
  await refused.answer({ code: 'error_offline_title' })
  const thrown = start()
  thrown.press()
  thrown.leave()
  await thrown.fail()

  expect(app.dialogs).toEqual([
    { action: m.common_ok(), title: m.error_offline_title() },
    { action: m.common_ok(), title: m.auth_unexpectedError() },
  ])
})

it('tells a save by a toast once the form was left, and goes nowhere', async () => {
  const form = start()
  form.press()
  form.leave()

  await form.answer(SAVED)

  expect(app.toasts).toEqual([{ title: m.common_saved(), type: 'success' }])
  expect(form.saved).toEqual([])
  expect(app.finished).toEqual([])
})

it('tells nothing of a closed account, to a form that was left or one that is still there', async () => {
  const left = start()
  left.press()
  left.leave()
  const open = start()
  open.press()
  app.accountOpen = false

  await left.answer(REFUSED)
  await open.answer(REFUSED)
  const saved = start()
  saved.press()
  saved.leave()
  await saved.answer(SAVED)

  expect(app.dialogs).toEqual([])
  expect(app.toasts).toEqual([])
  expect(open.form().refusal).toBeUndefined()
})
