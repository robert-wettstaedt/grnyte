import { formatMetres, isImperialRegion } from '@grnyte/shared/i18n/units'
import { getLocales } from 'expo-localization'
import type { ComponentProps } from 'react'
import { m } from '../../../paraglide/messages'
import { getLocale } from '../../../paraglide/runtime'
import type { DistanceLine } from './DistanceLine'
import type { Line } from './line'

/** A place's line in the reader's words and units. */
export function wordsOf(line: Line, waiting: boolean): Pick<ComponentProps<typeof DistanceLine>, 'kind' | 'words'> {
  switch (line.kind) {
    case 'ask':
      return waiting
        ? { kind: 'waiting', words: m.blocks_add_locating() }
        : { kind: 'ask', words: m.common_showDistance() }
    case 'away': {
      const distance = formatMetres(
        line.metres,
        getLocale(),
        isImperialRegion(getLocales()[0]?.regionCode ?? undefined),
      )
      return { kind: 'distance', words: m.areas_distanceAway({ distance }) }
    }
    case 'here':
      return { kind: 'distance', words: m.areas_youAreHere() }
    case 'none':
      return { kind: 'none', words: '' }
  }
}
