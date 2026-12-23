import type { RootContent } from 'mdast'
import { toString } from 'mdast-util-to-string'
import { ScrollView, Text, View } from 'react-native'
import { MONO, type Look } from '../look'
import { inline } from '../spans/inline'
import { Item } from './Item'
import { Paragraph } from './Paragraph'
import { TableBlock } from './TableBlock'

/** The sizes of the PWA's stylesheet, by heading level. */
const HEADINGS = [32, 24, 20, 16, 14, 13.5]
/** How iOS grows them with the text size: a large title less than the text, so its words still fit, yet in order. */
const RAMPS = ['title2', 'headline', 'headline'] as const

// fallow-ignore-next-line complexity -- one branch per kind of block; drawn by the stories
export function Block({ look, node }: { look: Look; node: RootContent }) {
  const { colors, text } = look
  switch (node.type) {
    case 'blockquote':
      return (
        <View style={{ borderColor: colors.border, borderLeftWidth: 4, gap: 16, paddingLeft: 16 }}>
          {node.children.map((child, index) => (
            <Block key={index} look={{ colors, text: { ...text, color: colors.muted } }} node={child} />
          ))}
        </View>
      )
    case 'code':
      return (
        <ScrollView horizontal style={{ backgroundColor: colors.surface, borderRadius: 6 }}>
          <Text selectable style={[text, MONO, { lineHeight: 20, padding: 16 }]}>
            {node.value}
          </Text>
        </ScrollView>
      )
    case 'heading': {
      const size = HEADINGS[node.depth - 1]
      const line = node.depth <= 2 && { borderBottomWidth: 1, borderColor: colors.border, paddingBottom: 6 }
      return (
        <View style={line}>
          <Text
            accessibilityRole="header"
            dynamicTypeRamp={RAMPS[node.depth - 1]}
            selectable
            style={[text, { fontSize: size, fontWeight: '600', lineHeight: size * 1.35 }]}
          >
            {inline(node.children, { colors, text: { ...text, fontSize: size, lineHeight: size * 1.35 } })}
          </Text>
        </View>
      )
    }
    case 'list':
      return (
        <View style={{ gap: node.spread ? 16 : 4 }}>
          {node.children.map((item, index) => (
            <Item
              checked={item.checked}
              key={index}
              look={look}
              marker={node.ordered ? `${(node.start ?? 1) + index}.` : undefined}
              words={item.children[0] == null ? undefined : toString(item.children[0])}
            >
              {item.children.map((child, at) => (
                <Block key={at} look={look} node={child} />
              ))}
            </Item>
          ))}
        </View>
      )
    case 'paragraph':
      return <Paragraph look={look} nodes={node.children} />
    case 'table':
      return <TableBlock look={look} node={node} />
    case 'thematicBreak':
      return <View style={{ backgroundColor: colors.border, height: 3 }} />
    default:
      return null
  }
}
