import { getReferences } from '@grnyte/shared/markdown/remark-references'
import { useGrades } from './names/grades'
import { NamedMarkdown } from './names/NamedMarkdown'
import { TYPES } from './names/references'
import { MarkdownText } from './text/MarkdownText'

interface Props {
  markdown: string
  preview?: boolean
}

/** A description, note or comment as it is stored: names and grades come from the device. */
export function Markdown({ markdown, preview }: Props) {
  const grades = useGrades()
  const ids = getReferences(markdown)
  // Most texts name nothing, and then no query runs.
  if (TYPES.every((type) => ids[type].length === 0)) {
    return <MarkdownText grades={grades} markdown={markdown} preview={preview} />
  }
  return <NamedMarkdown grades={grades} ids={ids} markdown={markdown} preview={preview} />
}
