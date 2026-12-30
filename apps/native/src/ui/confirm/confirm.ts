import { Keyboard } from 'react-native'
import type { ConfirmRequest } from './buttons'
import { createConfirmer } from './request'

/** The open question, for `ConfirmHost`. */
export const questions = createConfirmer()

/** The open notice, for `ConfirmHost`. Apart from the questions, so that a failure never answers an open one. */
export const notices = createConfirmer()

/**
 * Asks before a step that matters and answers what was chosen, `undefined` for Cancel. The dialog closes at once,
 * so the caller reports what the step did.
 */
export const confirm = (request: Omit<ConfirmRequest, 'alone'>) => {
  // As in `Sheet`.
  Keyboard.dismiss()
  return questions.ask(request)
}

/** Says something that only needs an OK, also over an open question. */
export const notify = (notice: Pick<ConfirmRequest, 'action' | 'title'>) => notices.ask({ ...notice, alone: true })
