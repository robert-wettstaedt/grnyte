import { background, contentShape, frame, padding, shapes } from '@expo/ui/swift-ui/modifiers'
import { PADDING, type TileLook } from './look'

const SHAPE = shapes.capsule()

/** A capsule, a circle when the tile is as wide as high. All of it is the target of the button or menu around it. */
export const tileShape = ({ fill, height, width }: TileLook) => [
  ...(width ? [frame({ height, width })] : [padding({ horizontal: PADDING }), frame({ minHeight: height })]),
  background(fill, SHAPE),
  contentShape(SHAPE),
]
