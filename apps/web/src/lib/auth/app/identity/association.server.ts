import { env } from '$env/dynamic/private'
import { appBundleIds } from '../contract/appIds.server'
import { APP_LINK_PREFIXES } from '../contract/constants'

/** The Android file; the app's intent filters scope its paths. Null until `ANDROID_CERT_SHA256` (a comma list). */
export function androidAssetLinks() {
  if (!env.ANDROID_CERT_SHA256) return null
  const fingerprints = env.ANDROID_CERT_SHA256.split(',').map((f) => f.trim())
  return appBundleIds().map((id) => ({
    relation: ['delegate_permission/common.handle_all_urls'],
    target: { namespace: 'android_app', package_name: id, sha256_cert_fingerprints: fingerprints },
  }))
}

/** The Apple file: content links, and `webcredentials` for the iOS sign-in return. Apple matches in order, so
 *  the excludes go first. Null until `IOS_APP_ASSOCIATION_ENABLED`: `APPLE_TEAM_ID` is set for web sign-in too. */
export function appleAssociation() {
  if (env.IOS_APP_ASSOCIATION_ENABLED !== 'true' || !env.APPLE_TEAM_ID) return null
  const apps = appBundleIds().map((id) => `${env.APPLE_TEAM_ID}.${id}`)
  const components = [
    { '/': '/auth/*', exclude: true },
    { '/': '/api/*', exclude: true },
    ...APP_LINK_PREFIXES.flatMap((p) => [{ '/': p }, { '/': `${p}/*` }]),
  ]
  return { applinks: { details: [{ appIDs: apps, components }] }, webcredentials: { apps } }
}
