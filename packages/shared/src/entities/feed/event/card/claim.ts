import type { CardAccolade } from '#entities/feed/event/card/card'
import type { MessageKey } from '#i18n/message/key'

/** What a card's claim says. Spans are rounded to nearest; years take over at 351 days, where months would say 12. */
export function claimMessage(
  accolade: CardAccolade['accolade'],
  name: string,
): { key: MessageKey; params: Record<string, unknown> } {
  if (accolade.kind === 'community') return { key: 'events_accoladeCommunity', params: {} }
  if (accolade.kind === 'ceiling') return { key: 'events_accoladeCeiling', params: { name } }

  const { days, sessions } = accolade
  if (days >= 351) {
    const years = Math.round((days / 365) * 2) / 2
    return { key: 'events_accoladeProjectYears', params: { name, sessions, years } }
  }
  if (days >= 61) {
    return { key: 'events_accoladeProjectMonths', params: { months: Math.round(days / 30.44), name, sessions } }
  }
  return { key: 'events_accoladeProject', params: { days, name, sessions } }
}
