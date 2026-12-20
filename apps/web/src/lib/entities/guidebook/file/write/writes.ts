import type { RemovalInput } from '$lib/entities/moderation/moderation/model/dto'
import { write } from '$lib/sync/write/write'
import { mutators } from '$lib/sync/zero/mutators'
import type { FileVisibility } from '../model/dto'

export const setFileVisibility = (fileId: string, visibility: FileVisibility) =>
  write(mutators.files.setVisibility({ fileId, visibility }))

export const setVideoSource = (fileId: string, source: null | string) =>
  write(mutators.files.setVideoSource({ fileId, source }))

export const deleteFile = (id: string, removal?: RemovalInput) => write(mutators.files.delete({ id, removal }))
