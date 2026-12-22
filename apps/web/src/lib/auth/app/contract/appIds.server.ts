import { env } from '$env/dynamic/private'
import { APP_BUNDLE_ID } from './constants'

/** The app IDs this stack answers to (`APP_BUNDLE_IDS`, a comma list). Only a developer's stack lists `rocks.grnyte.dev`. */
export function appBundleIds(): string[] {
  const ids = (env.APP_BUNDLE_IDS ?? '')
    .split(',')
    .map((id) => id.trim())
    .filter(Boolean)
  return ids.length > 0 ? ids : [APP_BUNDLE_ID]
}
