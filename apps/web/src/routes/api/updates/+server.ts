import type { RequestHandler } from './$types'
// Signed offline by `apps/native/scripts/updates-key.mjs`, so the key never sits on the server.
import answer from './answer.json'

const BOUNDARY = 'grnyte'
// The iOS client finds the end only with the line break after the last boundary.
const BODY = [
  `--${BOUNDARY}`,
  'content-disposition: form-data; name="directive"',
  'content-type: application/json',
  `expo-signature: sig="${answer.signature}", keyid="${answer.keyid}", alg="rsa-v1_5-sha256"`,
  '',
  answer.body,
  `--${BOUNDARY}--`,
  '',
].join('\r\n')

// The update check of `expo-updates`, answered "no update available" to every build. Called by native builds from
// the first one on (none released yet), without `X-App-Version`. It keeps answering until `app_versions.required`
// passes the last build that calls it. The request carries a random ID of the install and may carry the text of the
// last crash: nothing here reads either.
export const GET: RequestHandler = () =>
  new Response(BODY, {
    headers: {
      'cache-control': 'private, max-age=0',
      'content-type': `multipart/mixed; boundary=${BOUNDARY}`,
      'expo-protocol-version': '1',
      'expo-sfv-version': '0',
    },
  })
