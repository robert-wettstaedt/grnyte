import { resolve } from '$app/paths'
import type * as z from '$lib/components/forms/validation/zod'
import { mutators } from '$lib/sync/mutators'
import { write } from '$lib/sync/write'
import type { feedbackSchema } from '../model/dto'

export const submitFeedback = (values: z.input<typeof feedbackSchema>) =>
  write(mutators.feedback.submit({ ...values, userAgent: navigator.userAgent.slice(0, 512) }), {
    redirectTo: resolve('/(app)/settings'),
  })
