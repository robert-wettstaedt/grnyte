import { emptyVersionOf } from '../check/fieldProps'
import { useCheck } from '../check/useCheck'
import { useFade } from '../fade/useFade'
import { previewOf, type PageFieldProps } from './page'

/** What the row shows on both systems: the start of the text, and the note or error below it. With two versions to choose
 *  from an empty one says so. */
export function usePageField(props: PageFieldProps, fades = true) {
  const nothing = (!props.waiting && emptyVersionOf(props)) || ''
  const own = previewOf(props.value ?? '')
  const preview = own || nothing
  const { duration, hidden, text } = useFade(preview, fades && !props.waiting ? props.version : undefined)
  const { failed, note } = useCheck({ ...props, empty: own === '' })
  // The higher version sets the height. While one fades out, the other is the one to come.
  const room = hidden ? preview : props.other == null ? undefined : previewOf(props.other) || nothing
  return { duration, failed, hidden, note, room, text }
}
