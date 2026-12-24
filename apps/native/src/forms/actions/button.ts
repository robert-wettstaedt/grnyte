/** A button below a form's fields, or on a page of its own. */
export type FormButtonProps = {
  /** Working: shows it and takes no press. */
  busy?: boolean
  /** Filled in the error colour. */
  destructive?: boolean
  disabled?: boolean
  /** As wide as its label, for buttons that share a row. */
  inline?: boolean
  label: string
  /** A muted line before a quiet action, as in "New here? Create account". */
  lead?: string
  onPress: () => void
  /** A second action beside the filled one. */
  outlined?: boolean
  /** A text link. */
  quiet?: boolean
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
