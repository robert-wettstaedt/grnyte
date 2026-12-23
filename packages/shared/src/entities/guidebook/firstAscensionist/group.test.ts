import { groupFirstAscensionists } from '#entities/guidebook/firstAscensionist/group'
import { expect, it } from 'vitest'

const row = (id: number, name: string, userFk?: number) => ({ id, name, userFk })

it('makes one entry of a climber who has a row in several regions', () => {
  expect(groupFirstAscensionists([row(1, 'Lynn'), row(2, ' lynn', 9)], 'en')).toEqual([
    { ids: [1, 2], name: 'Lynn', userFk: 9 },
  ])
})

it("sorts by name in the reader's language", () => {
  const names = (locale: string) =>
    groupFirstAscensionists([row(1, 'Zoe'), row(2, 'Ömer'), row(3, 'Olga')], locale).map(({ name }) => name)
  expect(names('de')).toEqual(['Olga', 'Ömer', 'Zoe'])
  // Swedish puts Ö after Z.
  expect(names('sv')).toEqual(['Olga', 'Zoe', 'Ömer'])
})
