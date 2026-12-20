import { command } from '$app/server'
import { passwordSchema } from '$lib/components/forms/validation/schemas'
import * as z from '$lib/components/forms/validation/zod'
import * as body from './password.server'

export const setNewPassword = command(z.object({ password: passwordSchema }), body.setNewPassword)
