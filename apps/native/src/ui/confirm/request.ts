import { confirmed } from '../../feedback/haptics'
import type { ConfirmAnswer, ConfirmRequest } from './buttons'

export type OpenRequest = {
  answer: (answer: ConfirmAnswer) => void
  /** For a dialog that reports its closing apart from the press that closed it, in either order. */
  closed: () => void
  id: number
  request: ConfirmRequest
}

/** Holds the one question that is open, for the host that draws it. Each is answered once, and a late press on it is ignored. */
export function createConfirmer() {
  let current: OpenRequest | undefined
  let lastId = 0
  const readers = new Set<() => void>()

  const show = (next: OpenRequest | undefined) => {
    current = next
    for (const reader of readers) reader()
  }

  const ask = (request: ConfirmRequest) =>
    new Promise<ConfirmAnswer>((resolve) => {
      if (readers.size === 0) return resolve(undefined)
      current?.answer(undefined)
      const next: OpenRequest = {
        answer: (answer) => {
          if (current !== next) return
          if (destroys(request, answer)) confirmed()
          show(undefined)
          resolve(answer)
        },
        closed: () => void setTimeout(() => next.answer(undefined)),
        id: ++lastId,
        request,
      }
      show(next)
    })

  return {
    ask,
    open: () => current,
    subscribe: (reader: () => void) => {
      readers.add(reader)
      return () => {
        readers.delete(reader)
        // Its host went, with the account it asked.
        if (readers.size === 0) current?.answer(undefined)
      }
    },
  }
}

const destroys = ({ destructive, second }: ConfirmRequest, answer: ConfirmAnswer) =>
  (answer === 'action' && destructive) || (answer === 'second' && second?.destructive)
