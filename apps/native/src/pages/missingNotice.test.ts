import { expect, it } from 'vitest'
import { m } from '../paraglide/messages'
import { missingNotice } from './missingNotice'

const page = { onRetry: () => {}, what: 'region' } as const

it('says that a region is not found, and nothing while it may still come', () => {
  expect(missingNotice({ ...page, state: 'notFound' })).toMatchObject({
    description: m.regions_notFound_body(),
    title: m.regions_notFound(),
  })
  expect(missingNotice({ ...page, state: 'loading' })).toBeUndefined()
  expect(missingNotice({ ...page, state: 'notDownloaded' })).toMatchObject({ title: m.error_notDownloaded_title() })
})

it('says why a climber is not found', () => {
  expect(missingNotice({ onRetry: () => {}, state: 'notFound', what: 'user' })).toMatchObject({
    description: m.profile_notFoundBody(),
    icon: 'user',
    title: m.profile_notFound(),
  })
})
