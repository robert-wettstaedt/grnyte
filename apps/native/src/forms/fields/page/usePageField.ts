import { useCheck } from '../check/useCheck'
import { previewOf, type PageFieldProps } from './page'

/** What the row shows on both systems: the start of the text, and the note or error below it. */
export function usePageField(props: PageFieldProps) {
  const text = previewOf(props.value)
  const { failed, note } = useCheck({ ...props, empty: text === '' })
  return { failed, note, text }
}
