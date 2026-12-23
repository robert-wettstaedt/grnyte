/**
 * Image upload staging: pure module shared by the browser (upload + validation)
 * and `finalizeImage` (the server side of the flow). Images are staged in a
 * private Supabase bucket because the app runs behind Vercel's 4.5MB body limit
 * and must not proxy file bytes; the server then moves them to image storage.
 */

import { randomId } from '$lib/components/forms/core/randomId'
import { extensionOf } from '@grnyte/shared/upload/limits'

/** The private Supabase bucket uploads are staged in (created in migration 0075). */
export const STAGING_BUCKET = 'staging'

/** Human file size, for the picker's constraint copy and its rejection messages. */
export const formatFileSize = (bytes: number): string =>
  bytes >= 1024 ** 3 ? `${(bytes / 1024 ** 3).toFixed(1)} GB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`

/** Entities an image can be attached to: mirrors the FK columns on `files`. */
export const fileEntityTypes = ['area', 'ascent', 'block', 'route'] as const
export type FileEntityType = (typeof fileEntityTypes)[number]

/** Media kinds a drop zone can accept. One field routes each file to its
 *  pipeline internally (images → staging, videos → Bunny): the split is
 *  transport, not UI. */
export type MediaKind = 'image' | 'video'

/**
 * A video's origin URL as typed: a bare host gets an `https://` prefix, blank means
 * "no source". Shared by the upload sheet and the after-the-fact editor so both send
 * the server the same shape.
 */
export const normalizeSource = (raw: string): string | undefined => {
  const trimmed = raw.trim()
  if (trimmed === '') {
    return undefined
  }
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`
}

/** Whether a normalized source is something the server's `z.url()` will take. Empty is fine. */
export const isValidSource = (source: string | undefined): boolean => {
  if (source == null) {
    return true
  }
  try {
    return new URL(source).hostname.includes('.')
  } catch {
    return false
  }
}

/**
 * Where the browser uploads to in the staging bucket: `<auth-uid>/<random>.<ext>`.
 * The uid prefix is what the bucket's RLS policies scope to; the random name avoids
 * collisions without coordination.
 */
export const stagingPath = (authUserId: string, fileName: string): string => {
  const extension = extensionOf(fileName)
  return `${authUserId}/${randomId()}${extension == null ? '' : `.${extension}`}`
}
