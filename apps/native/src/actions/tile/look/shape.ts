import { background, contentShape, frame, padding, shapes } from '@expo/ui/swift-ui/modifiers'

const SHAPE = shapes.roundedRectangle({ cornerRadius: 18, roundedCornerStyle: 'continuous' })

/** As wide as the row lets it. All of it is the target of the button or menu around it. */
export const tileShape = (fill: string) => [
  padding({ vertical: 8 }),
  frame({ maxWidth: Infinity }),
  background(fill, SHAPE),
  contentShape(SHAPE),
]
