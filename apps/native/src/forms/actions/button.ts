import type { SymbolIconName } from '@grnyte/shared/theme/icons'

/** A button below a form's fields, or on a page of its own. */
export type FormButtonProps = {
  /** Working: shows it and takes no press. */
  busy?: boolean
  /** Filled in the error colour. */
  destructive?: boolean
  disabled?: boolean
  /** Drawn in the label's place, for Android's top bar. iOS's bar has buttons of its own. */
  icon?: SymbolIconName
  /** As wide as its label, for buttons that share a row. */
  inline?: boolean
  label: string
  /** A muted line before a quiet action, as in "New here? Create account". */
  lead?: string
  /** Outlined, on a ground of its own such as a marked row, where the tint (iOS) or the outline (Android) is too weak. */
  neutral?: boolean
  onPress: () => void
  /** A second action beside the filled one. */
  outlined?: boolean
  /** A text link. */
  quiet?: boolean
  /** What a screen reader says, where that is more than the label. */
  said?: string
  /** The size for a list's row: the system's regular one on iOS, Material's extra small one on Android. */
  small?: boolean
  testID: string
}

/** What both platforms' buttons read from their props. */
export const flags = ({
  busy = false,
  disabled = false,
  inline = false,
  outlined = false,
  quiet = false,
}: FormButtonProps) => ({
  busy,
  off: disabled,
  outlined,
  quiet,
  wide: !inline && !quiet,
})
