import { getReferences } from '@grnyte/shared/markdown/remark-references'
import { useGrades } from './names/grades'
import { nameReferences, namesNothing } from './names/references'
import { WithReferences } from './names/WithReferences'
import { MarkdownText } from './text/MarkdownText'

interface Props {
  markdown: string
  preview?: boolean
}

/** A description, note or comment as it is stored: names and grades come from the device. */
export function Markdown({ markdown, preview }: Props) {
  const grades = useGrades()
  const ids = getReferences(markdown)
  if (namesNothing(ids)) return <MarkdownText grades={grades} markdown={markdown} preview={preview} />
  return (
    <WithReferences ids={ids}>
      {(references) => (
        <MarkdownText grades={grades} markdown={nameReferences(markdown, references)} preview={preview} />
      )}
    </WithReferences>
  )
}
