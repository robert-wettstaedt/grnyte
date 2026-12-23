import { useSyncExternalStore } from 'react'
import { notices, questions } from './confirm'
import { ConfirmDialog } from './ConfirmDialog'

/** Draws the open question, and a notice over it. Once, in the signed-in layout: signing out answers both with nothing. */
export function ConfirmHost() {
  const question = useSyncExternalStore(questions.subscribe, questions.open)
  const notice = useSyncExternalStore(notices.subscribe, notices.open)
  return (
    <>
      {question == null ? null : <ConfirmDialog key={question.id} open={question} />}
      {notice == null ? null : <ConfirmDialog key={`notice-${notice.id}`} open={notice} />}
    </>
  )
}
