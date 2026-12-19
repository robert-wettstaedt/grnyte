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

it('offers Move, Merge and Delete at once, all of which queue on the device', () => {
  render(RestructureRows, { ...rows, ...noop })

  expect(screen.getByRole('button', { name: /Move to/ })).toHaveProperty('disabled', false)
  expect(screen.getByRole('button', { name: /Merge/ })).toHaveProperty('disabled', false)
  expect(screen.queryByText('Available once it’s uploaded')).toBeNull()
  expect(screen.getByRole('button', { name: 'Delete block' })).toHaveProperty('disabled', false)
})
