import { defineMutator } from '@rocicorp/zero'
import { feedbackSchema } from '../model/dto'

export const feedbackMutatorDefs = {
  feedback: {
    submit: defineMutator(feedbackSchema, async () => {}),
  },
}
