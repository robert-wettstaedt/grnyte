import { appEndpoint } from '$lib/auth/app/endpoint.server'
import { finalizeVideo } from '$lib/entities/guidebook/file/upload/finalize.server'
import { authedRun } from '$lib/infra/remote/access/authed.server'

export const POST = appEndpoint('uploads/video', {
  auth: 'bearer',
  handler: async (input) => {
    const { id } = await authedRun((ctx) => finalizeVideo(input, ctx))
    return { id }
  },
})
