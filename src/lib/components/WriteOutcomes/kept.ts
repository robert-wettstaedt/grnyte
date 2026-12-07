import type { Refusal } from '$lib/powersync/queue'
import { refusals } from '$lib/state/engine'

/** The refused edit's form, restoring it. */
export const restoreHref = ({ href, id }: { href: string; id: string }) =>
  `${href}${href.includes('?') ? '&' : '?'}restore=${id}`

/** The refused edit kept for an entity page (`routes:4`; a topo's lines show on its block's). */
export const keptEdit = (page: string) =>
  refusals().find(({ subject }) => subject?.page === page && (subject.what === 'edit' || subject.what === 'lines'))

/** An edit's refusal already shows on its entity page (the review line) and on the form restoring it. */
export const shownOnPage = (
  { href, id, subject }: Pick<Refusal, 'href' | 'id' | 'subject'>,
  pathname: string,
  restore: null | string,
) =>
  (subject?.what === 'edit' || subject?.what === 'lines') &&
  (pathname === `/${subject.page.replace(':', '/')}` ||
    (href != null && pathname === href.split('?')[0] && restore === id))
