import { m } from '../../paraglide/messages'
import { ASCENT_TYPES } from '../types'
import type { filterChoices, TypeFilter } from './filter'

/** The filter's choices as they read: the form's word and how many ascents it leaves, "Flash (3)". */
export const typeLabels = (choices: ReturnType<typeof filterChoices>): { key: TypeFilter; label: string }[] =>
  choices.map(({ count, key }) => ({
    key,
    label: `${key === 'all' ? m.ascents_filterAll() : ASCENT_TYPES[key].label()} (${count})`,
  }))
