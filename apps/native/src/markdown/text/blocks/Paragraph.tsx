import type { PhrasingContent } from 'mdast'
import { Text } from 'react-native'
import type { Look } from '../look'
import { inline } from '../spans/inline'
import { imagesApart } from '../tree'
import { Picture } from './Picture'

export function Paragraph({ look, nodes }: { look: Look; nodes: PhrasingContent[] }) {
  return imagesApart(nodes).map((part, index) => {
    const [first] = part
    // The URL in the key: a corrected one is tried again after the old one failed.
    if (first.type === 'image')
      return <Picture alt={first.alt ?? ''} key={`${index}:${first.url}`} look={look} url={first.url} />
    return (
      <Text key={index} selectable style={look.text}>
        {inline(part, look.colors)}
      </Text>
    )
  })
}
