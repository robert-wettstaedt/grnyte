import { command } from '$app/server'
import { passwordSchema } from '$lib/components/forms/schemas'
import * as z from '$lib/components/forms/zod'
import * as body from './password.server'

export const setNewPassword = command(z.object({ password: passwordSchema }), body.setNewPassword)
