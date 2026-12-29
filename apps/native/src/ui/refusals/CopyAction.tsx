import { useCopy } from '../../handoff/useCopy'
import { m } from '../../paraglide/messages'
import { ToastAction } from '../toast/ToastAction'

/** Copies the person's words, and says so on the button for a moment. */
export function CopyAction({ text }: { text: string }) {
  const { copied, copy } = useCopy(m.queued_copied())
  return (
    <ToastAction
      done={{ label: m.queued_copied(), shown: copied }}
      label={m.queued_copy()}
      onPress={() => void copy(text)}
      testID="refusalCopy"
    />
  )
}
