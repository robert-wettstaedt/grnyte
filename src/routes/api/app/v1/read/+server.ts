import { appEndpoint } from '$lib/auth/app/endpoint.server'
import { requireAuthed } from '$lib/remote/authed.server'
import { readQuery } from '$lib/zero/read.server'

export const POST = appEndpoint('read', {
  auth: 'bearer',
  handler: async ({ args, name }) => ({
    data: (await readQuery({ args, as: requireAuthed().claims.sub, name })) ?? null,
  }),
})
