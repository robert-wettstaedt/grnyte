import { ASCENT_STATUS_COLORS } from '@grnyte/shared/theme/colors'
import { m } from '../paraglide/messages'

export type AscentType = keyof typeof ASCENT_STATUS_COLORS

/** How each type looks and reads: the web's glyph, its name in a form, and how the ascent went as a past word. */
export const ASCENT_TYPES = {
  attempt: { icon: { name: 'circle-dashed' }, label: m.ascents_form_typeAttempt, went: m.ascents_statusTried },
  flash: { icon: { filled: true, name: 'bolt' }, label: m.ascents_form_typeFlash, went: m.ascents_statusFlashed },
  redpoint: { icon: { name: 'check' }, label: m.ascents_form_typeRedpoint, went: m.ascents_statusRedpointed },
  repeat: { icon: { name: 'sync' }, label: m.ascents_form_typeRepeat, went: m.ascents_statusRepeated },
} as const satisfies Record<AscentType, object>

/** The web's order. */
export const TYPE_ORDER = ['flash', 'redpoint', 'attempt', 'repeat'] as const satisfies readonly AscentType[]

/** The ground of a type's icon: its color at 16 %, as on the web. */
export const groundOf = (color: string) => `${color}29`
