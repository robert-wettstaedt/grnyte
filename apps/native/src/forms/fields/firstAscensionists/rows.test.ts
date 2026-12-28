import { expect, it } from 'vitest'
import { rowsOf, toggled } from './rows'

const LENA = { name: 'Lena' }
const JONAS = { name: 'Jonas', userFk: 5, username: 'highball' }
const REGION = [LENA, JONAS, { name: 'Amelie' }]
const ME = { id: 7, username: 'robin' }

const rows = (over: Partial<Parameters<typeof rowsOf>[0]> = {}) =>
  rowsOf({
    answer: 'answered',
    kept: [],
    locale: 'en',
    me: ME,
    meWord: 'Me',
    opened: [],
    region: REGION,
    search: '',
    value: [],
    ...over,
  })
const names = (over?: Parameters<typeof rows>[0]) =>
  rows(over).groups.map((group) => group.map(({ person }) => person.name))

it('lists the reader first, then the others by name', () => {
  expect(names()).toEqual([['robin', 'Amelie', 'Jonas', 'Lena']])
})

it('puts those chosen before the others, in the order they were chosen', () => {
  expect(names({ kept: [LENA, JONAS], value: [LENA, JONAS] })).toEqual([
    ['Lena', 'Jonas'],
    ['robin', 'Amelie'],
  ])
})

it('moves no row on a tap, neither chosen nor taken off', () => {
  expect(names({ value: [LENA] })).toEqual(names())
  expect(names({ kept: [LENA], value: [] })).toEqual(names({ kept: [LENA], value: [LENA] }))
})

it('knows the reader by their account and gives them the name the region has for them', () => {
  const region = [...REGION, { name: 'Robin H.', userFk: 7, username: 'robin' }]
  const [[me]] = rows({ region, value: [{ name: 'Robin H.', userFk: 7 }] }).groups
  expect(me).toMatchObject({ isMe: true, person: { name: 'Robin H.', userFk: 7 }, selected: true })
  expect(names({ region })).toEqual([['Robin H.', 'Amelie', 'Jonas', 'Lena']])
})

it('gives the reader the name they were chosen under while the region’s names are missing', () => {
  const opened = [{ name: 'Robin H.', userFk: 7 }]
  const [[me]] = rows({ answer: 'arriving', kept: opened, opened, region: [], value: [] }).groups
  expect(me).toMatchObject({ isMe: true, person: { name: 'Robin H.', userFk: 7 } })
  expect(names({ answer: 'unanswered', opened, region: [], search: 'robin h.', value: opened })).toEqual([['Robin H.']])
})

it('shows a name only once, whatever its case', () => {
  expect(names({ region: [...REGION, { name: 'lena' }, { name: 'Robin' }] })).toEqual(names())
})

it('shows someone chosen twice only once', () => {
  const twice = [LENA, { name: 'lena', userFk: 9 }]
  expect(names({ kept: twice, value: twice })).toEqual([['Lena'], ['robin', 'Amelie', 'Jonas']])
  expect(names({ search: 'le', value: [{ name: 'Lea' }, { name: 'LEA' }] })).toEqual([['Lena', 'Lea', 'le']])
})

it('shows someone else who has the name the reader was chosen under', () => {
  const kept = [
    { name: 'Paul', userFk: 7 },
    { name: 'Paul', userFk: 8 },
  ]
  expect(names({ kept })).toEqual([
    ['robin', 'Paul'],
    ['Amelie', 'Jonas', 'Lena'],
  ])
})

it('shows two names that someone else’s account has as two people, as the save does', () => {
  const region = [
    { name: 'Ada', userFk: 9 },
    { name: 'Ada L.', userFk: 9 },
  ]
  const value = [region[1]]
  expect(names({ region })).toEqual([['robin', 'Ada', 'Ada L.']])
  expect(rows({ region, value }).groups[0].map(({ selected }) => selected)).toEqual([false, false, true])
  expect(toggled(region, region[1], { me: ME, opened: [], region })).toEqual([region[0]])
})

it('takes the reader for the person who has their name, as the save does', () => {
  const region = [{ name: 'Robin', userFk: 9, username: 'other' }]
  expect(rows({ region, value: [region[0]] }).groups).toMatchObject([[{ isMe: true, selected: true }]])
})

it('finds names and usernames with case ignored, and the reader by the word for them', () => {
  const found = (search: string) => rows({ search }).groups[0].filter(({ offered }) => !offered)
  expect(found(' LEN ').map(({ person }) => person.name)).toEqual(['Lena'])
  expect(found('HIGHB').map(({ person }) => person.name)).toEqual(['Jonas'])
  expect(names({ meWord: 'Ich', search: 'ich' })[0][0]).toBe('robin')
})

it('leaves out what is past the limit, but nobody who is chosen', () => {
  const region = Array.from({ length: 40 }, (_, i) => ({ name: `Person ${i + 1}` }))
  const { groups, left } = rows({ me: undefined, region, value: [{ name: 'Person 40' }] })
  expect(groups[0]).toHaveLength(31)
  expect(groups[0][30].person.name).toBe('Person 40')
  expect(left).toBe(9)
})

it('keeps someone past the limit in place when they are taken off', () => {
  const region = Array.from({ length: 40 }, (_, i) => ({ name: `Person ${i + 10}` }))
  const last = { name: 'Person 49' }
  const found = (value: { name: string }[]) => names({ kept: [last], region, search: 'person', value })
  expect(found([])).toEqual(found([last]))
})

it('offers a name that nobody has, after those that match, and keeps it there once chosen', () => {
  expect(rows({ search: 'Le' }).groups[0].map(({ offered }) => offered)).toEqual([false, true])
  expect(names({ search: 'Le', value: [{ name: 'Le' }] })).toEqual([['Lena', 'Le']])
  expect(rows({ search: 'Le', value: [{ name: 'Le' }] }).groups[0][1]).toMatchObject({ isNew: true, offered: false })
})

it('offers no name that is too short, taken or the reader’s', () => {
  const region = [...REGION, { name: 'R. Hale', userFk: 7 }]
  for (const search of ['L', ' L ', 'lena', 'ROBIN', 'me']) {
    expect(
      rows({ region, search })
        .groups.flat()
        .some(({ offered }) => offered),
      search,
    ).toBe(false)
  }
})

it('offers nothing while more names may come, and calls nobody new before all are there', () => {
  expect(rows({ answer: 'arriving', search: 'Paul' }).groups).toEqual([])
  expect(rows({ answer: 'unanswered', search: 'Paul' }).groups[0][0]).toMatchObject({ isNew: false, offered: true })
})

it('adds a person at the end and takes them off, by account or by name', () => {
  expect(toggled([LENA], JONAS, { me: ME, opened: [], region: REGION })).toEqual([LENA, { name: 'Jonas', userFk: 5 }])
  expect(toggled([LENA, JONAS], { name: 'LENA' }, { me: ME, opened: [], region: REGION })).toEqual([JONAS])
  expect(
    toggled([{ name: 'Robin H.', userFk: 7 }], { name: 'robin', userFk: 7 }, { me: ME, opened: [], region: REGION }),
  ).toEqual([])
})
