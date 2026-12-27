import type { IconName } from '@grnyte/shared/theme/icons'
import { m } from '../../paraglide/messages'

export interface Kind {
  icon: IconName
  word: string
}

/** What kind of thing a name stands for, as an icon and a word. A sector is never called an area. */
export function kindOf(kind: 'area' | 'block' | 'route' | 'sector'): Kind {
  if (kind === 'block') return { icon: 'block', word: m.common_block() }
  if (kind === 'route') return { icon: 'route', word: m.common_route() }
  return { icon: 'area', word: kind === 'sector' ? m.areas_typeSector() : m.areas_typeArea() }
}
