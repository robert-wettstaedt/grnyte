import { eventLines } from '#entities/feed/event/card/line'
import { event } from '#entities/feed/event/event.harness'
import { describe, expect, it } from 'vitest'

const change = (columnName: string, partial: object = {}) => ({
  columnName,
  newValue: 'new',
  objectId: undefined,
  objectType: undefined,
  oldValue: 'old',
  ...partial,
})

describe('eventLines', () => {
  it('gives one line per changed column, all under the event that changed them', () => {
    const lines = eventLines(event({ changes: [change('name'), change('description')], id: 7, verb: 'update' }))

    expect(lines.map((line) => [line.id, line.columnName, line.oldValue, line.newValue])).toEqual([
      [7, 'name', 'old', 'new'],
      [7, 'description', 'old', 'new'],
    ])
  })

  it('still gives an update without changes a line of its own', () => {
    expect(eventLines(event({ verb: 'update' }))).toHaveLength(1)
  })

  it('names the block a reorder moved, inside the area the event is about', () => {
    const [line] = eventLines(
      event({
        changes: [change('order:12', { objectId: 12, objectType: 'block' })],
        objectId: 3,
        objectType: 'area',
        verb: 'update',
      }),
    )

    expect(line).toMatchObject({ objectId: 12, objectType: 'block', parentId: 3, parentType: 'area' })
  })

  it('calls a column cleared only when its change left it empty', () => {
    const lines = eventLines(
      event({ changes: [change('a', { newValue: undefined }), change('b', { newValue: '' }), change('c')] }),
    )

    expect(lines.map((line) => line.cleared)).toEqual([true, true, false])
    expect(eventLines(event({ verb: 'create' }))[0].cleared).toBe(false)
  })

  it.each([
    ['a parking spot that was set', { metadata: '47.1,8.5', objectType: 'area', verb: 'add' }, 'parking location'],
    [
      'a parking spot that was cleared',
      { metadata: '47.1,8.5', objectType: 'area', verb: 'remove' },
      'parking location',
    ],
    ['a block that lost its pin', { metadata: '47.1,8.5', objectType: 'block', verb: 'remove' }, 'location'],
    ['a removed photo', { metadata: 'photo', objectType: 'route', verb: 'remove' }, 'file'],
    ['a claimed first ascent', { metadata: 'Ada', objectType: 'user', verb: 'add' }, 'first ascensionist'],
    ['a member who was removed', { objectType: 'user', verb: 'remove' }, 'role'],
    ['an invitation that was withdrawn', { metadata: 'a@b.test', objectType: 'user', verb: 'remove' }, 'invitation'],
    ['an invitation', { metadata: 'a@b.test', objectType: 'user', verb: 'invite' }, 'invitation'],
    ['somebody who joined', { objectType: 'user', verb: 'join' }, 'role'],
    ['somebody who left', { objectType: 'user', verb: 'leave' }, 'membership'],
    ['an upload', { objectType: 'file', verb: 'add' }, undefined],
  ] as const)('tells %s from the verbs it shares', (_, partial, columnName) => {
    expect(eventLines(event(partial))[0].columnName).toBe(columnName)
  })

  it('gives an added parking spot its coordinates, and an upload no value', () => {
    const added = (partial: object) => eventLines(event({ verb: 'add', ...partial }))[0].newValue
    expect(added({ metadata: '47.1,8.5', objectType: 'area' })).toBe('47.1,8.5')
    expect(added({ metadata: 'photo', objectType: 'file' })).toBeUndefined()
  })

  it('shows what an invitation or a removal wrote down about itself', () => {
    expect(eventLines(event({ metadata: 'a@b.test', objectType: 'user', verb: 'invite' }))[0].newValue).toBe('a@b.test')
    expect(eventLines(event({ metadata: 'photo', verb: 'remove' }))[0].oldValue).toBe('photo')
    expect(eventLines(event({ metadata: 'photo', verb: 'create' }))[0]).toMatchObject({
      newValue: undefined,
      oldValue: undefined,
    })
  })

  it('scopes a logged ascent by its type, and no other line', () => {
    const entity = { ascentType: 'flash', name: 'Rampe' } as const

    expect(eventLines(event({ entity, objectType: 'ascent', verb: 'create' }))[0].value).toBe('flash')
    expect(eventLines(event({ entity, objectType: 'ascent', verb: 'update' }))[0].value).toBeUndefined()
  })
})
