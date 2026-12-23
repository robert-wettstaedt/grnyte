import { remarkDisableLinks } from '#markdown/remark-disable-links'
import { remarkGrades, type MarkdownGrade } from '#markdown/remark-grades'
import { remarkLimitDepth } from '#markdown/remark-limit-depth'
import { remarkReferences, type EncloseOptions, type ReferenceLabels } from '#markdown/remark-references'
import { remarkSafeUrls } from '#markdown/remark-safe-urls'
import remarkGfm from 'remark-gfm'
import remarkParse from 'remark-parse'
import { unified } from 'unified'

interface MarkdownOptions {
  /** For text inside a link or a pressable row, where no second link may sit. */
  disableLinks?: boolean
  encloseReferences?: EncloseOptions
  grades: readonly MarkdownGrade[]
  labels: ReferenceLabels
}

/** Markdown to its transformed tree, for both apps: the web app adds an HTML step, the native app draws the tree. */
export const markdownProcessor = ({ disableLinks = false, encloseReferences, grades, labels }: MarkdownOptions) => {
  const processor = unified()
    .use(remarkParse)
    .use(remarkLimitDepth)
    .use(remarkGfm)
    .use(remarkReferences, { encloseReferences, labels })
    .use(remarkGrades, { grades })

  if (disableLinks) {
    processor.use(remarkDisableLinks)
  }

  // Last, so it also covers whatever the passes above produced.
  return processor.use(remarkSafeUrls)
}
