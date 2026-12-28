import { useCheck } from '../check/useCheck'
import { useFade } from '../fade/useFade'
import { previewOf, type PageFieldProps } from './page'

/** What the row shows on both systems: the start of the text, and the note or error below it. */
export function usePageField(props: PageFieldProps) {
  const preview = previewOf(props.value)
  const { duration, hidden, text } = useFade(preview, props.version)
  const { failed, note } = useCheck({ ...props, empty: preview === '' })
  // The higher version sets the height. While one fades out, the other is the one to come.
  const room = hidden ? preview : props.other == null ? undefined : previewOf(props.other)
  return { duration, failed, hidden, note, room, text }
}
