import type { Nodes } from 'mdast'
import { toString } from 'mdast-util-to-string'
import { Fragment, type ReactNode } from 'react'
import { Text } from 'react-native'
import { badgeColors, type MarkdownColors } from '../../colors'
import { MONO } from '../look'
import { openLink } from './openLink'

/** The text inside a block: nested text, as only that wraps like a sentence. */
export const inline = (nodes: Nodes[], colors: MarkdownColors): ReactNode =>
  nodes.map((node, index) => <Fragment key={index}>{span(node, colors)}</Fragment>)

// fallow-ignore-next-line complexity -- one branch per kind of text; drawn by the stories
function span(node: Nodes, colors: MarkdownColors): ReactNode {
  const inner = 'children' in node ? inline(node.children, colors) : null
  switch (node.type) {
    case 'break':
      return '\n'
    case 'code':
      return node.value
    case 'delete':
      return <Text style={{ textDecorationLine: 'line-through' }}>{inner}</Text>
    case 'emphasis':
      return <Text style={{ fontStyle: 'italic' }}>{inner}</Text>
    case 'footnoteReference':
      return <Text style={{ color: colors.tint, fontSize: 12 }}>[{node.label}]</Text>
    case 'image':
      return node.alt
    case 'inlineCode':
      return <Text style={[MONO, { backgroundColor: colors.surface }]}>{node.value}</Text>
    case 'link':
      return (
        <Text
          accessibilityRole="link"
          // Holding a link is for copying the text, so it must not open.
          onLongPress={() => undefined}
          onPress={() => openLink(node.url)}
          style={{ color: colors.tint }}
        >
          {/* An image without words would leave nothing to tap. */}
          {toString(node) === '' ? node.url : inner}
        </Text>
      )
    case 'strong':
      if (node.data?.gradeId != null) {
        // No-break spaces: as padding, which text inside text does not take on iOS, and so that a badge never wraps.
        const label = `\u00a0${toString(node).replaceAll(' ', '\u00a0')}\u00a0`
        return <Text style={[badgeColors(node.data.gradeId), { fontWeight: '600' }]}>{label}</Text>
      }
      if (node.data?.missing) return <Text style={{ color: colors.muted, fontStyle: 'italic' }}>{inner}</Text>
      return <Text style={{ fontWeight: '600' }}>{inner}</Text>
    case 'text':
      return node.value
    default:
      // A block in a one-line preview: its words.
      return inner
  }
}
