import { appEndpoint } from '$lib/auth/app/endpoint.server'
import { requireAuthed } from '$lib/infra/remote/access/authed.server'
import { readQuery } from '$lib/sync/read/read.server'

export const POST = appEndpoint('read', {
  auth: 'bearer',
  handler: async ({ args, name }) => ({
    data: (await readQuery({ args, as: requireAuthed().claims.sub, name })) ?? null,
  }),
})
