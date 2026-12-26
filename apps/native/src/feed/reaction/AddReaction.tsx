import { useRef, useState } from 'react'
import { StyleSheet, useWindowDimensions, View, type LayoutRectangle } from 'react-native'
import { Icon } from '../../icons/Icon'
import { m } from '../../paraglide/messages'
import { useTheme } from '../../theme/useTheme'
import { EmojiSheet } from '../emoji/EmojiSheet'
import { Chip } from './Chip'
import { EmojiChoice } from './EmojiChoice'

interface Props {
  onChoose: (emoji: string) => void
  /** The emoji the reader holds. */
  own: string | undefined
}

/** The button that offers the five emoji, and all of them behind a plus. */
export function AddReaction({ onChoose, own }: Props) {
  const { muted } = useTheme()
  const { fontScale } = useWindowDimensions()
  // Nothing until the first tap, so that only a button somebody used has a native part.
  const [open, setOpen] = useState<'all' | 'five' | 'none'>()
  // As it was on opening, or the mark would jump while the bubble closes.
  const [marked, setMarked] = useState(own)
  // Where the bubble opens out of. It stays as the bubble closes: the button makes room for the new reaction by then.
  const [anchor, setAnchor] = useState<LayoutRectangle>()
  const place = useRef<LayoutRectangle>(undefined)
  const choose = (emoji: string) => {
    // The second of two quick taps lands while it closes, and would take the reaction back.
    if (open === 'none') return
    setOpen('none')
    onChoose(emoji)
  }
  return (
    <>
      <Chip
        accessibilityLabel={m.reactions_add()}
        look="plain"
        onLayout={({ nativeEvent: { layout } }) => {
          place.current = layout
          if (open === 'five' || open === 'all') setAnchor(layout)
        }}
        onPress={() => {
          setAnchor(place.current)
          setMarked(own)
          setOpen('five')
        }}
        testID="react"
      >
        <Icon color={muted} name="smilePlus" size={18 * fontScale} />
      </Chip>
      {open != null && anchor && (
        <View
          pointerEvents="box-none"
          style={[styles.anchor, { height: anchor.height, left: anchor.x, top: anchor.y, width: anchor.width }]}
        >
          <EmojiChoice
            onAll={() => setOpen((now) => (now === 'five' ? 'all' : now))}
            onChoose={choose}
            onClose={() => setOpen((now) => (now === 'five' ? 'none' : now))}
            open={open === 'five'}
            own={marked}
          />
          <EmojiSheet onChoose={choose} onClose={() => setOpen('none')} open={open === 'all'} own={marked} />
        </View>
      )}
    </>
  )
}

const styles = StyleSheet.create({ anchor: { position: 'absolute' } })
