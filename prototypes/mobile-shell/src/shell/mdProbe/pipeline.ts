import type { Root } from 'mdast'
import rehypeStringify from 'rehype-stringify'
import remarkGfm from 'remark-gfm'
import remarkParse from 'remark-parse'
import remarkRehype from 'remark-rehype'
import { unified } from 'unified'
import { remarkDisableLinks } from './remark-disable-links'
import { remarkGrades } from './remark-grades'
import { remarkReferences } from './remark-references'
import { remarkSafeUrls } from './remark-safe-urls'
import type { Grade } from './stubs'

const base = (grades: Grade[], disableLinks: boolean) => {
  const p = unified().use(remarkParse).use(remarkGfm).use(remarkReferences, { encloseReferences: 'anchor' }).use(remarkGrades, { grades })
  if (disableLinks) p.use(remarkDisableLinks)
  return p.use(remarkSafeUrls)
}

/** Same chain as the PWA's convertMarkdownToHtmlSync. */
export const toHtml = (md: string, grades: Grade[], disableLinks = false): string =>
  String(base(grades, disableLinks).use(remarkRehype).use(rehypeStringify).processSync(md).value)

/** The native path: stop at the transformed mdast and render it with RN components. */
export const toTree = (md: string, grades: Grade[], disableLinks = false): Root => {
  const p = base(grades, disableLinks)
  return p.runSync(p.parse(md)) as Root
}
