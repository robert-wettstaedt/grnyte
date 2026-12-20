import { resolve } from '$app/paths'
import type * as z from '$lib/components/forms/validation/zod'
import { write } from '$lib/sync/write/write'
import { mutators } from '$lib/sync/zero/mutators'
import type { feedbackSchema } from '../model/dto'

export const submitFeedback = (values: z.input<typeof feedbackSchema>) =>
  write(mutators.feedback.submit({ ...values, userAgent: navigator.userAgent.slice(0, 512) }), {
    redirectTo: resolve('/(app)/settings'),
  })
