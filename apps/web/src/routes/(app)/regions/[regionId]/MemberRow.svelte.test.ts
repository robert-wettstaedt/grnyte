import '$lib/components/forms/core/screen.fixture'
import type { AppRole } from '$lib/entities/membership/rolePermission/model/dto'
import { fireEvent, render, screen } from '@testing-library/svelte'
import { beforeAll, expect, it, vi } from 'vitest'
import MemberRow from './MemberRow.svelte'

Element.prototype.animate = (() => ({ cancel() {} })) as never

// Modal preloads this unawaited on import; a teardown mid-load fails the run as an unhandled error.
beforeAll(() => import('$lib/components/overlay/Modal/Modal.mobile.svelte'))

const row = (owner: boolean) =>
  render(MemberRow, {
    canLeave: true,
    canManage: false,
    makeOwnerHref: undefined,
    member: { id: 1, invitedBy: undefined, role: 'region_admin', userId: 7, username: 'ada' },
    onLeave: () => {},
    onRemove: () => {},
    onRole: () => async () => {},
    owner,
    regionName: 'Harz',
    self: false,
  })

it('labels the owner Owner rather than Admin', () => {
  row(true)
  expect(screen.getByText('Owner')).toBeTruthy()
})

it('labels an admin who is not the owner by their role', () => {
  row(false)
  expect(screen.getByText('Admin')).toBeTruthy()
})

it("shows a chosen role at once, then another admin's later change", async () => {
  const member = (role: AppRole) => ({ id: 1, invitedBy: undefined, role, userId: 7, username: 'ada' })
  let saved = () => {}
  const { rerender } = render(MemberRow, {
    canLeave: true,
    canManage: true,
    makeOwnerHref: undefined,
    member: member('region_user'),
    onLeave: () => {},
    onRemove: () => {},
    onRole: () => () => new Promise<void>((resolve) => (saved = resolve)),
    owner: false,
    regionName: 'Harz',
    self: false,
  })
  const row = screen.getByRole('button', { name: /ada/ })
  expect(row.textContent).toContain('User')

  await fireEvent.click(row)
  await fireEvent.click(await screen.findByRole('button', { name: 'Maintainer' }))
  expect(row.textContent).toContain('Maintainer')

  saved()
  await rerender({ member: member('region_maintainer') })
  await rerender({ member: member('region_admin') })
  await vi.waitFor(() => expect(row.textContent).toContain('Admin'))
})

it('names what a role is for at the click, even while an earlier role is still being saved', async () => {
  const picked: string[] = []
  render(MemberRow, {
    canLeave: true,
    canManage: true,
    makeOwnerHref: undefined,
    member: { id: 1, invitedBy: undefined, role: 'region_user', userId: 7, username: 'ada' },
    onLeave: () => {},
    onRemove: () => {},
    onRole: (role) => {
      picked.push(role)
      return () => new Promise<void>(() => {})
    },
    owner: false,
    regionName: 'Harz',
    self: false,
  })
  const row = screen.getByRole('button', { name: /ada/ })
  await fireEvent.click(row)
  await fireEvent.click(await screen.findByRole('button', { name: 'Maintainer' }))
  await fireEvent.click(row)
  await fireEvent.click(await screen.findByRole('button', { name: 'Admin' }))

  expect(picked).toEqual(['region_maintainer', 'region_admin'])
})
