import { creditParts, type CreditPart } from '@grnyte/shared/map/layers/credit'

/** A region's admin-written HTML credit as text and safe links, never `{@html}`. */
export const parseCredit = (html: string): CreditPart[] =>
  creditParts(new DOMParser().parseFromString(html, 'text/html').body)
