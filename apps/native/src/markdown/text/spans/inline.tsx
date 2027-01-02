import type { Nodes } from 'mdast'
import { toString } from 'mdast-util-to-string'
import { Fragment, type ReactNode } from 'react'
import { Text } from 'react-native'
import { MONO, type Look } from '../look'
import { ArrivingName } from './ArrivingName'
import { GradeBadge } from './GradeBadge'
import { openLink } from './openLink'

/** The text inside a block: nested text, as only that wraps like a sentence. */
export const inline = (nodes: Nodes[], look: Look): ReactNode =>
  nodes.map((node, index) => <Fragment key={index}>{span(node, look)}</Fragment>)

// fallow-ignore-next-line complexity -- one branch per kind of text; drawn by the stories
function span(node: Nodes, look: Look): ReactNode {
  const { colors } = look
  const inner = 'children' in node ? inline(node.children, look) : null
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
      return <Text style={[MONO, { backgroundColor: colors.fill }]}>{node.value}</Text>
    case 'link':
      return (
        <Text
          accessibilityRole="link"
          // Holding a link is for copying the text, so it must not open.
          onLongPress={() => undefined}
          onPress={() => openLink(node.url, look.open)}
          style={{ color: colors.tint }}
        >
          {/* An image without words would leave nothing to tap. */}
          {toString(node) === '' ? node.url : inner}
        </Text>
      )
    case 'strong':
      if (node.data?.gradeId != null)
        return <GradeBadge gradeId={node.data.gradeId} label={toString(node)} look={look} />
      if (node.data?.arriving) return <ArrivingName look={look} />
      if (node.data?.missing) return <Text style={{ color: colors.muted, fontStyle: 'italic' }}>{inner}</Text>
      return <Text style={{ fontWeight: '600' }}>{inner}</Text>
    case 'text':
      return node.value
    default:
      // A block in a two-line preview: its words.
      return inner
  }
}
