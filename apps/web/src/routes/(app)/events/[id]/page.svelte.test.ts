import '$lib/components/forms/core/screen.fixture'
import { EVENT_CASES } from '$lib/entities/feed/event/cases/index'
import { render } from '@testing-library/svelte'
import { expect, it, vi } from 'vitest'
import Page from './+page.svelte'

const event = EVENT_CASES.flatMap((entry) => entry.events).find((row) => row.entity?.files?.length)!
const file = event.entity!.files![0]
const viewer = vi.hoisted(() => vi.fn())
const location = vi.hoisted(() => ({ params: { id: '7' }, url: new URL('http://localhost/events/7') }))

vi.mock('$env/dynamic/public', () => ({ env: {} }))
vi.mock('$app/state', () => ({ page: location }))
vi.mock('$lib/entities/feed/event/model/resources.svelte', () => ({
  eventList: () => ({ data: [event], phase: { empty: false, kind: 'answered' } }),
}))
vi.mock('$lib/entities/guidebook/topo/model/resources.svelte', () => ({ toposByBlockIds: () => ({ data: new Map() }) }))
vi.mock('$lib/ui/context/global.svelte', () => ({
  getGlobalState: () => ({ grades: [], gradingScale: 'FB', user: undefined, userRegions: [] }),
}))
// The thread runs queries of its own; these tests are about the card.
vi.mock('$lib/entities/feed/reaction/comments/Comments.svelte', () => ({ default: () => {} }))
vi.mock('$lib/entities/feed/reaction/comments/CommentComposer.svelte', () => ({ default: () => {} }))
vi.mock('$lib/entities/feed/reaction/comments/thread.svelte', () => ({ createThread: () => ({}) }))
vi.mock('$lib/entities/feed/reaction/emoji/Reactions.svelte', () => ({ default: () => {} }))
vi.mock('$lib/entities/guidebook/file/media/viewer/MediaViewer.svelte', () => ({
  default: (_anchor: Node, props: { file: { id: string } }) => viewer(props.file.id),
}))

it('opens the photo of the card that `?media=` names', () => {
  location.url = new URL(`http://localhost/events/7?media=${file.id}`)
  render(Page)

  expect(viewer.mock.calls).toEqual([[file.id]])
})

it('opens no viewer without the param', () => {
  viewer.mockClear()
  location.url = new URL('http://localhost/events/7')
  render(Page)

  expect(viewer).not.toHaveBeenCalled()
})
