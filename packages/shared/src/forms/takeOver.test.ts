import { climberKey } from '#entities/guidebook/route/climbers'
import { describe, expect, it } from 'vitest'
import { takeOver } from './takeOver'

type Climber = { name: string; userFk: null | number }
const nobody = () => false
const ada = { name: 'Ada', userFk: null }
const ben = { name: 'Ben', userFk: 7 }
const cleo = { name: 'Cleo', userFk: null }

describe('takeOver', () => {
  it('shows what others changed in a field the person left alone', () => {
    const seed = { grade: 5, text: 'Old' }
    const stored = { grade: 5, text: 'New' }
    expect(takeOver({ seed, stays: nobody, stored, values: seed })).toEqual({ seed: stored, values: stored })
  })

  it('keeps a space typed at the end while nobody else changed the text', () => {
    const typed = { text: 'Old ' }
    const { values } = takeOver({ seed: { text: 'Old' }, stays: nobody, stored: { text: 'Old' }, values: typed })
    expect(values).toEqual(typed)
  })

  it('keeps what the person changed, and what that replaces, also where others changed it too', () => {
    const seed = { grade: 5, text: 'Old' }
    const values = { grade: 6, text: 'Mine' }
    expect(takeOver({ seed, stays: nobody, stored: { grade: 5, text: 'Theirs' }, values })).toEqual({ seed, values })
  })

  it('leaves a field alone that stays, and one that is not on the device yet', () => {
    const seed = { grade: 5, pin: { lat: 1 } as undefined | { lat: number }, text: 'Old' }
    const stored = { grade: 8, pin: undefined, text: 'New' }
    const stays = (field: string) => field === 'grade'
    const next = { grade: 5, pin: { lat: 1 }, text: 'New' }
    expect(takeOver({ seed, stays, stored, values: seed })).toEqual({ seed: next, values: next })
  })

  it('applies only the own additions and removals to a list', () => {
    const seed = { tags: ['SD', 'high', 'slab'] }
    const stored = { tags: ['SD', 'slab', 'benchmark'] }
    const values = { tags: ['SD', 'high', 'project'] }
    expect(takeOver({ lists: { tags: String }, seed, stays: nobody, stored, values })).toEqual({
      seed: stored,
      values: { tags: ['SD', 'benchmark', 'project'] },
    })
  })

  it('hands back the same list where only the order is another one', () => {
    const [seed, values] = [{ tags: ['SD', 'high'] }, { tags: ['high', 'SD'] }]
    const next = takeOver({ lists: { tags: String }, seed, stays: nobody, stored: { tags: ['high', 'SD'] }, values })
    expect(next.seed.tags).toBe(seed.tags)
    expect(next.values.tags).toBe(values.tags)
  })

  it('merges first ascensionists, also one who was renamed meanwhile', () => {
    const seed: { by: Climber[] } = { by: [ada, ben] }
    const stored = { by: [ada, { ...ben, name: 'Benjamin' }, cleo] }
    const values = { by: [ben] }
    expect(takeOver({ lists: { by: climberKey }, seed, stays: nobody, stored, values }).values).toEqual({
      by: [{ ...ben, name: 'Benjamin' }, cleo],
    })
  })

  it('changes nothing more the second time', () => {
    const lists = { tags: String }
    const stored = { tags: ['SD', 'benchmark'], text: 'New' }
    const first = takeOver({
      lists,
      seed: { tags: ['SD'], text: 'Old' },
      stays: nobody,
      stored,
      values: { tags: ['project'], text: 'Old' },
    })
    expect(first.values).toEqual({ tags: ['benchmark', 'project'], text: 'New' })
    expect(takeOver({ lists, ...first, stays: nobody, stored })).toEqual(first)
  })
})
