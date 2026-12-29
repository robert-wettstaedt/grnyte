import { createModifier } from '@expo/ui/swift-ui/modifiers'

/**
 * The row a form scrolls to, by the name of its field. `ask` counts: a new one scrolls, also to the same row.
 * `focused` is whether that field got the focus: the form then scrolls again, to clear the keyboard.
 */
export type Target = { ask: number; focused: boolean; row: string }

/** On the form: scrolls to the row with `id(row)`. From `modules/scroll-to-row`, as Expo UI has nothing for it. */
export const scrollToRow = (target: Target | undefined, animated: boolean) =>
  createModifier('scrollToRow', { animated, ...target })
