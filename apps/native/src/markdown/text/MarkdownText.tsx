import type { MarkdownGrade } from '@grnyte/shared/markdown/remark-grades'
import { Text, View } from 'react-native'
import { Block } from './blocks/Block'
import { Item } from './blocks/Item'
import { useMarkdownLook } from './look'
import { inline } from './spans/inline'
import { markdownTree } from './tree'

interface Props {
  grades: readonly MarkdownGrade[]
  /** References already named (`nameReferences`), or none. */
  markdown: string
  /** One muted line without links or images, for a row that is pressable itself. */
  preview?: boolean
}

/** Somebody's Markdown as the PWA renders it, in native text and views. */
export function MarkdownText({ grades, markdown, preview = false }: Props) {
  const look = useMarkdownLook()
  const { colors } = look
  const line = { colors, text: { color: colors.muted, fontSize: 12, lineHeight: 20 } }
  const { blocks, footnotes } = markdownTree(markdown, grades, preview)
  if (preview) {
    return (
      <Text numberOfLines={1} style={line.text}>
        {inline(blocks, line)}
      </Text>
    )
  }
  const small = { colors, text: { color: colors.muted, fontSize: 14, lineHeight: 21 } }
  return (
    <View style={{ gap: 16 }}>
      {blocks.map((node, index) => (
        <Block key={index} look={look} node={node} />
      ))}
      {footnotes.length === 0 ? null : (
        <View style={{ borderColor: colors.border, borderTopWidth: 1, gap: 4, paddingTop: 12 }}>
          {footnotes.map((note, index) => (
            <Item key={note.identifier} look={small} marker={`${index + 1}.`}>
              {note.children.map((node, at) => (
                <Block key={at} look={small} node={node} />
              ))}
            </Item>
          ))}
        </View>
      )}
    </View>
  )
}
