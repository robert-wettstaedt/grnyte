import { event } from '@grnyte/shared/entities/feed/event/event.harness'
import { groupEvents } from '@grnyte/shared/entities/feed/event/grouping'
import type { EventChangeItem, EventListItem } from '@grnyte/shared/entities/feed/event/item'
import { describe, expect, it } from 'vitest'
import { changedIn, changeOf } from './changed'

const change = (columnName: string, oldValue?: string, newValue?: string): EventChangeItem => ({
  columnName,
  newValue,
  objectId: undefined,
  objectType: undefined,
  oldValue,
})
const edit = (objectId: number, name: string | undefined, ...changes: EventChangeItem[]): Partial<EventListItem> => ({
  changes,
  entity: name == null ? undefined : { name },
  objectId,
  objectType: 'route',
  // Edits in one block are one entry.
  parent: { id: 5, type: 'block' },
  verb: 'update',
})
const entry = (...events: Partial<EventListItem>[]) =>
  groupEvents(events.map((each, id) => event({ actorFk: 1, createdAt: id * 60_000, id, ...each })))[0]
/** Each place with the columns it lists. */
const changed = (...events: Partial<EventListItem>[]) =>
  changedIn(entry(...events)).map(({ lines, name }) => [name, ...lines.map((line) => changeOf(line).field.labelKey)])

const grade = change('gradeFk', '10', '12')

describe('changedIn', () => {
  it('lists two edits of one route as one place, the newest first', () => {
    expect(changed(edit(1, 'Riss', grade), edit(1, 'Riss', change('name', 'Spalt', 'Riss')))).toEqual([
      ['Riss', 'events_fieldName', 'events_fieldGrade'],
    ])
  })

  it('names each of two routes', () => {
    expect(changed(edit(1, 'Riss', grade), edit(2, 'Kante', grade))).toEqual([
      ['Kante', 'events_fieldGrade'],
      ['Riss', 'events_fieldGrade'],
    ])
  })

  it('names the one changed route among several', () => {
    expect(changed(edit(1, 'Riss', grade), { ...edit(2, 'Kante'), verb: 'create' })).toEqual([
      ['Riss', 'events_fieldGrade'],
    ])
  })

  it('names a deleted route by its last name, if it was renamed', () => {
    const renamed = edit(1, undefined, grade, change('name', 'Spalt', 'Riss'))
    expect(changed(renamed)).toEqual([['Riss', 'events_fieldGrade', 'events_fieldName']])
    expect(changed(edit(1, undefined, grade))).toEqual([[undefined, 'events_fieldGrade']])
  })

  it('calls a member whose name has not arrived someone, as the sentence does', () => {
    const role = change('role', 'region_user', 'region_maintainer')
    expect(changed({ ...edit(1, undefined, role), objectType: 'user', parent: undefined })).toEqual([
      ['Someone', 'events_fieldRole'],
    ])
  })

  it('puts the source of a video to the place it is on', () => {
    const source = change('source', undefined, 'https://example.com/a')
    const video = { ...edit(1, 'Riss', source), objectId: 'f1', objectType: 'file' } as const
    const [{ key }] = changedIn(entry({ ...video, parent: { id: 1, type: 'route' } }))
    expect(key).toBe('route:1')
  })

  it('lists a changed text and a changed position, and leaves out topos until they can be drawn', () => {
    const text = change('description', 'a', 'b')
    expect(changed(edit(1, 'Riss', text))).toEqual([['Riss', 'events_fieldDescription']])
    const parent = { id: 1, type: 'area' } as const
    const block = {
      ...edit(1, 'Block', change('location', undefined, '47.1,8.5')),
      objectType: 'block',
      parent,
    } as const
    expect(changed(block)).toEqual([['Block', 'events_fieldLocation']])
    expect(changed({ ...block, changes: [change('topo')] })).toEqual([])
  })

  it('lists a parking spot that was added or removed, which has no change of its own', () => {
    const parking = { ...edit(1, 'Sektor'), metadata: '47.1,8.5', objectType: 'area', parent: undefined } as const
    expect(changed({ ...parking, verb: 'add' })).toEqual([['Sektor', 'events_fieldParkingLocation']])
    expect(changed({ ...parking, verb: 'remove' })).toEqual([['Sektor', 'events_fieldParkingLocation']])
  })

  it('lists nothing for an import or a new route', () => {
    expect(changed({ ...edit(1, 'Riss', grade), batch: 'b1', batchSize: 40 })).toEqual([])
    expect(changed({ ...edit(1, 'Riss'), verb: 'create' })).toEqual([])
  })
})
