import { cardRow, cardSql, COMMENT, storedCard, type CardNode } from '#powersync/cardTree'
import { zeroShapes } from '#powersync/schema'
import { describe, expect, it } from 'vitest'

const columns = (alias: string) => zeroShapes.users.map(([, from]) => `'${from}', ${alias}."${from}"`).join(', ')

const node: Exclude<CardNode, { text: string }> = {
  key: 'card',
  nested: [
    { key: 'friend', on: '{a}.nid = {p}.user_settings_fk', table: 'users' },
    { key: 'others', many: '{a}.nid', on: '{a}.auth_user_fk = {p}.auth_user_fk', table: 'users' },
    { key: 'tags', text: '(select 1)' },
  ],
  on: '',
  table: 'users',
}

describe('cardSql', () => {
  it('builds a row, a related row and a list, each under a fresh alias', () => {
    expect(cardSql(node, 'u')).toBe(
      `json_object(${columns('u')}, ` +
        `'friend', json((select json_object(${columns('n1')}) from users n1 where n1.nid = u.user_settings_fk)), ` +
        `'others', json((select json_group_array(json(json_object(${columns('n2')})) order by n2.nid) from users n2 where n2.auth_user_fk = u.auth_user_fk)), ` +
        `'tags', (select 1))`,
    )
    expect(cardSql({ key: 'tags', text: '(select 1)' }, 'u')).toBe('(select 1)')
  })

  it('keeps a fixed alias and nests the comment thread two levels deep', () => {
    const sql = cardSql(COMMENT, 'r')
    expect(sql.startsWith(`json_object('auth_user_fk', r."auth_user_fk"`)).toBe(true)
    expect(sql).toContain('from users n1 where n1.nid = r.user_fk')
    expect(sql).toContain('from reactions n2 where n2.parent_fk = r.nid and n2.deleted_at is null')
    expect(sql).toContain('from reactions n4 where n4.parent_fk = n2.nid and n4.deleted_at is null')
  })
})

describe('cardRow', () => {
  it('maps each level to Zero rows, a missing row to undefined and a missing list to []', () => {
    const row = cardRow(node, {
      friend: { nid: 2, username: 'b' },
      nid: 1,
      others: [{ nid: 3 }],
      tags: '["x"]',
      username: 'a',
    })
    expect(row).toMatchObject({ friend: { id: 2, username: 'b' }, id: 1, others: [{ id: 3 }], tags: ['x'] })
    expect(cardRow(node, { nid: 1 })).toMatchObject({ friend: undefined, others: [], tags: [] })
  })
})

describe('storedCard', () => {
  it('gives a card that maps to the same Zero rows, at every level', () => {
    const card = { friend: { nid: 2, username: 'b' }, nid: 1, others: [{ nid: 3 }], tags: '["x"]', username: 'a' }
    const zero = cardRow(node, card)
    const back = storedCard(node, zero)
    expect(back).toMatchObject(card)
    expect(cardRow(node, back)).toEqual(zero)
  })

  it('keeps a missing row missing and a missing list empty', () => {
    const zero = cardRow(node, { nid: 1 })
    expect(storedCard(node, zero)).toMatchObject({ friend: null, others: [], tags: '[]' })
    expect(cardRow(node, storedCard(node, zero))).toEqual(zero)
  })
})
