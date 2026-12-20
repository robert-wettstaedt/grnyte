import { command } from '$app/server'
import { authedCommand } from '$lib/infra/remote/access/authed.server'
import {
  deleteFileSchema,
  fileVisibilitySchema,
  finalizeImageSchema,
  finalizeVideoSchema,
} from '../guidebook/file/model/dto'
import * as body from '../guidebook/file/upload/finalize.server'
import { deleteMediaFileRow, setFileVisibilityRow } from '../guidebook/file/write/edit.server'

export const finalizeImage = command(finalizeImageSchema, async (input) => ({ data: await body.finalizeImage(input) }))

/** First half of the video upload: the host's video object and its presigned upload. */
export const createBunnyVideo = command(body.createBunnyVideo)

// The bodies live in `edit.server.ts`, with the file mutators. The `/f` share page keeps
// `setFileVisibility` and `deleteFile`: it renders outside `(app)`, with no Zero client.

export const setFileVisibility = authedCommand(fileVisibilitySchema, (args, ctx) => setFileVisibilityRow(args, ctx))

export const deleteFile = authedCommand(deleteFileSchema, (args, ctx) => deleteMediaFileRow(args, ctx))

/** Second half: attaches the uploaded video, in one RLS transaction. */
export const finalizeVideo = authedCommand(finalizeVideoSchema, async (input, ctx) => ({
  data: await body.finalizeVideo(input, ctx),
}))
