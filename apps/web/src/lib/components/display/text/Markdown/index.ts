/**
 * The client half of the markdown pipeline: rendering already-enriched markdown, with no
 * database in reach. Everything that needs a `db` (resolving `!type:id!` tokens against
 * real rows) lives in `./enrich.server`, because pulling that in would drag the whole
 * Drizzle schema into the client bundle. See the header there for the full reasoning.
 */
import type { Grade } from '$lib/entities/guidebook/attributes/grade/model/dto'
import { markdownProcessor } from '@grnyte/shared/markdown/processor'
import type { EncloseOptions } from '@grnyte/shared/markdown/remark-references'
import rehypeStringify from 'rehype-stringify'
import remarkRehype from 'remark-rehype'
import { referenceLabels } from './referenceLabels'

export const convertMarkdownToHtmlSync = (
  markdown: null | string | undefined,
  grades: Grade[],
  encloseReferences?: EncloseOptions,
  disableLinks = false,
): string => {
  if (markdown == null) {
    return ''
  }

  const result = markdownProcessor({ disableLinks, encloseReferences, grades, labels: referenceLabels })
    .use(remarkRehype)
    .use(rehypeStringify)
    .processSync(markdown)

  if (typeof result.value !== 'string') {
    throw new Error('Failed to convert markdown to html')
  }

  return result.value
}
