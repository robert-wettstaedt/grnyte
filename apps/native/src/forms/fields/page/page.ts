import type { Ref } from 'react'
import type { FieldProps, Held } from '../check/fieldProps'

export type Clearing = { clear: () => void }

/** A long text, typed on a page of its own. */
export type PageFieldProps = Omit<FieldProps<string>, 'onChange'> & {
  /** Opens the page, whose text area is `TextPage`. */
  onOpen: () => void
  /** The other version, where two can be chosen from. Its height is kept free, so that the choice stays under the finger. */
  other?: string
  /** Which version `value` is: a change of it fades. */
  version?: string
} & Held<string>

export type TextPageProps = {
  /** Empties the text, which only the first `value` is written to. */
  clearing?: Ref<Clearing>
  label: string
  name: string
  onChangeText: (text: string) => void
  placeholder: string
  /** Shown above the text, where the bar has no room for it. */
  title?: string
  /** Only the first one is written to it: text written back by a slow JS thread drops keys. */
  value: string
}

/** How many lines of the text the row shows. */
export const PREVIEW_LINES = 3

/** The text as the row shows it: an empty line would take one of the few. */
export const previewOf = (text: string) => text.trim().replace(/\s*\n\s*/g, '\n')
