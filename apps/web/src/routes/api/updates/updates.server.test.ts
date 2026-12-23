import { createVerify } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { GET } from './+server'

const certificate = readFileSync('../native/certs/code-signing.crt', 'utf8')

/** The answer as the update client reads it: one boundary from the header, CRLF lines, a blank line before the body. */
async function read(response: Response) {
  const boundary = /^multipart\/mixed; boundary=(\S+)$/.exec(response.headers.get('content-type') ?? '')?.[1]
  const text = await response.text()
  const part = text.slice(`--${boundary}\r\n`.length, -`\r\n--${boundary}--\r\n`.length)
  expect(text).toBe(`--${boundary}\r\n${part}\r\n--${boundary}--\r\n`)
  const [head, body, ...rest] = part.split('\r\n\r\n')
  expect(rest).toEqual([])
  return { body, headers: Object.fromEntries(head.split('\r\n').map((line) => line.split(/: (.*)/, 2))) }
}

const answer = async () => GET({} as never)

it('answers "no update available", uncached, in version 1 of the protocol', async () => {
  const response = await answer()

  expect(response.status).toBe(200)
  expect(response.headers.get('expo-protocol-version')).toBe('1')
  expect(response.headers.get('expo-sfv-version')).toBe('0')
  expect(response.headers.get('cache-control')).toBe('private, max-age=0')
  const { body, headers } = await read(response)
  expect(JSON.parse(body)).toEqual({ type: 'noUpdateAvailable' })
  expect(headers).toMatchObject({
    'content-disposition': 'form-data; name="directive"',
    'content-type': 'application/json',
  })
})

it('is signed with the key of the certificate the app embeds', async () => {
  const { body, headers } = await read(await answer())
  const [, signature] = /^sig="([^"]+)", keyid="main", alg="rsa-v1_5-sha256"$/.exec(headers['expo-signature'])!

  expect(createVerify('RSA-SHA256').update(body).verify(certificate, signature, 'base64')).toBe(true)
})
