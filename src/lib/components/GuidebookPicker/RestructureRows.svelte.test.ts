import { render, screen } from '@testing-library/svelte'
import { expect, it } from 'vitest'
import RestructureRows from './RestructureRows.svelte'

const rows = {
  canMerge: true,
  canMove: true,
  close: () => {},
  deleteIcon: 'trash' as const,
  deleteLabel: 'Delete block',
}
const noop = { ondelete: () => {}, onmerge: () => {}, onmove: () => {} }

it('holds Merge until the row is uploaded, and leaves Move and Delete, which queue on the device', () => {
  render(RestructureRows, { ...rows, ...noop, waiting: true })

  expect(screen.getByRole('button', { name: /Move to/ })).toHaveProperty('disabled', false)
  expect(screen.getByRole('button', { name: /Merge/ })).toHaveProperty('disabled', true)
  expect(screen.getAllByText('Available once it’s uploaded')).toHaveLength(1)
  expect(screen.getByRole('button', { name: 'Delete block' })).toHaveProperty('disabled', false)
})
