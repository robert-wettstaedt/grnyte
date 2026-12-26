import { Host, Popover, Rectangle } from '@expo/ui/swift-ui'
import { opacity } from '@expo/ui/swift-ui/modifiers'
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { StyleSheet, View, type HostInstance } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { bubbleOpens } from './outsideTap'

export interface BubbleProps {
  /** Expo UI parts of the platform. */
  children: ReactNode
  /** After a tap outside. Closing with `open` does not call it. */
  onClose: () => void
  open: boolean
}

/** The bubble with its arrow, and a little air. It keeps its size at the largest text. */
const ROOM = 90

/**
 * A small surface out of the view it is rendered in, which it covers without taking its touches. Render it from the first
 * opening on and leave it there: removed while it closes, it would be gone at once.
 */
export function Bubble({ children, onClose, open }: BubbleProps) {
  const { top } = useSafeAreaInsets()
  const anchor = useRef<HostInstance>(null)
  // The bubble's edge with the arrow. Left to choose, iOS puts it beside a button at the screen's edge, over what stands
  // there, and one that is given holds even where the bubble is cut off. Measured per opening, because pages scroll.
  const [arrow, setArrow] = useState<'bottom' | 'top'>('bottom')
  const [measured, setMeasured] = useState(false)
  if (!open && measured) setMeasured(false)
  useLayoutEffect(() => {
    if (open)
      anchor.current?.measureInWindow((_, y) => {
        setArrow(y - top < ROOM ? 'top' : 'bottom')
        setMeasured(true)
      })
  }, [open, top])
  useEffect(() => (open ? bubbleOpens(onClose) : undefined), [onClose, open])
  return (
    <View accessibilityElementsHidden pointerEvents="none" ref={anchor} style={StyleSheet.absoluteFill}>
      <Host style={StyleSheet.absoluteFill}>
        <Popover arrowEdge={arrow} isPresented={open && measured} onIsPresentedChange={(shown) => !shown && onClose()}>
          <Popover.Trigger>
            <Rectangle modifiers={[opacity(0)]} />
          </Popover.Trigger>
          <Popover.Content>{children}</Popover.Content>
        </Popover>
      </Host>
    </View>
  )
}
