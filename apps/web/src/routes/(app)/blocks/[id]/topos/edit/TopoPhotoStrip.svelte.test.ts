import { fireEvent, render, screen } from '@testing-library/svelte'
import { beforeEach, expect, it, vi } from 'vitest'
import TopoPhotoStrip from './TopoPhotoStrip.svelte'

// jsdom has neither; the desktop Modal reads both.
vi.stubGlobal('matchMedia', () => ({ addEventListener() {}, matches: true, removeEventListener() {} }))
vi.stubGlobal(
  'ResizeObserver',
  class {
    disconnect() {}
    observe() {}
    unobserve() {}
  },
)
vi.mock('$lib/ui/context/motion.svelte', () => ({ motion: () => 0, prefersStill: () => true }))
const connection = vi.hoisted(() => ({ online: true }))
vi.mock('$lib/ui/connectivity/online.svelte', () => ({ isOnline: () => connection.online }))

const photo = { id: 1, imagePath: 'topos/1.jpg' }
const props = {
  currentTopoId: undefined,
  onAddPhoto: () => {},
  onDeletePhoto: () => {},
  onReplacePhoto: () => {},
  onSelect: () => {},
  photoBusy: false,
  topos: [],
}

beforeEach(() => {
  connection.online = true
})

it('offers adding a photo online', () => {
  render(TopoPhotoStrip, { props })

  const add = screen.getByRole<HTMLButtonElement>('button', { name: 'Add photo' })
  expect(add.disabled).toBe(false)
  expect(screen.getByText('Add')).not.toHaveClass('invisible')
  // The offline label stays laid out (hidden) so the tile keeps one width.
  expect(screen.getByText('Offline')).toHaveClass('invisible')
  expect(screen.queryByText('Photos need a connection.')).toBeNull()
})

it('turns adding a photo off offline and says why inside the tile', () => {
  connection.online = false
  render(TopoPhotoStrip, { props: { ...props, topos: [photo] } })

  const add = screen.getByRole<HTMLButtonElement>('button', { name: 'Add photo' })
  expect(add.disabled).toBe(true)
  expect(screen.getByText('Offline')).not.toHaveClass('invisible')
  expect(screen.getByText('Add')).toHaveClass('invisible')
  expect(add).toHaveAccessibleDescription('Photos need a connection.')
  // No floating hint beside the tile.
  expect(screen.queryByText('Photos need a connection.')).toBeNull()
})

it('turns replacing a photo off offline', async () => {
  connection.online = false
  render(TopoPhotoStrip, { props: { ...props, currentTopoId: photo.id, topos: [photo] } })

  await fireEvent.click(await screen.findByRole('button', { name: 'More' }))
  const replace = await screen.findByRole<HTMLButtonElement>('button', { name: /Replace photo/ })
  expect(replace.disabled).toBe(true)
  expect(replace).toHaveTextContent('Photos need a connection.')
})

it('keeps deleting an own photo offline, and turns the removal choice off offline', async () => {
  connection.online = false
  const { unmount } = render(TopoPhotoStrip, { props: { ...props, currentTopoId: photo.id, topos: [photo] } })
  await fireEvent.click(await screen.findByRole('button', { name: 'More' }))
  expect((await screen.findByRole<HTMLButtonElement>('button', { name: /Delete photo/ })).disabled).toBe(false)
  unmount()

  render(TopoPhotoStrip, {
    props: { ...props, currentTopoId: photo.id, deleteNeedsConnection: true, topos: [photo] },
  })
  await fireEvent.click(await screen.findByRole('button', { name: 'More' }))
  const remove = await screen.findByRole<HTMLButtonElement>('button', { name: /Delete photo/ })
  expect(remove.disabled).toBe(true)
  expect(remove).toHaveTextContent('Removing someone else’s photo needs a connection.')
})
