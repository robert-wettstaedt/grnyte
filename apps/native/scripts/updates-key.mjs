/**
 * Makes the key that signs over-the-air updates: its certificate, which the app embeds, and the signed "no update"
 * answer the server gives. The key goes to the file you name, outside the repo, and from there to Bitwarden.
 *
 *   node apps/native/scripts/updates-key.mjs <key file>
 */
import {
  convertCertificateToCertificatePEM,
  convertKeyPairToPEM,
  generateKeyPair,
  generateSelfSignedCodeSigningCertificate,
  signBufferRSASHA256AndVerify,
} from '@expo/code-signing-certificates'
import { writeFileSync } from 'node:fs'
import { relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const [target] = process.argv.slice(2)
const repo = fileURLToPath(new URL('../../..', import.meta.url))
if (target == null || !relative(repo, resolve(target)).startsWith('..')) {
  throw new Error('Name the file the private key goes to, outside the repo')
}

const keyPair = generateKeyPair()
const validityNotBefore = new Date()
const validityNotAfter = new Date()
// Builds in use past this date take no update any more, so it outlives any of them.
validityNotAfter.setFullYear(validityNotAfter.getFullYear() + 20)
const certificate = generateSelfSignedCodeSigningCertificate({
  commonName: 'grnyte updates',
  keyPair,
  validityNotAfter,
  validityNotBefore,
})

const body = JSON.stringify({ type: 'noUpdateAvailable' })
const signature = signBufferRSASHA256AndVerify(keyPair.privateKey, certificate, Buffer.from(body))

// `wx`: never overwrite a key.
writeFileSync(target, convertKeyPairToPEM(keyPair).privateKeyPEM, { flag: 'wx', mode: 0o600 })
writeFileSync(new URL('../certs/code-signing.crt', import.meta.url), convertCertificateToCertificatePEM(certificate))
writeFileSync(
  new URL('../../web/src/routes/api/updates/answer.json', import.meta.url),
  `${JSON.stringify({ body, keyid: 'main', signature }, null, 2)}\n`,
)
