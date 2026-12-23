import { describe, expect, it } from 'vitest'
import { linkTarget } from './links'

const ORIGIN = 'https://grnyte.example'

describe('linkTarget', () => {
  it.each(['/routes/12', '/areas/1', '/blocks/3', '/users/7', `${ORIGIN}/routes/12`])('opens %s in the app', (url) => {
    expect(linkTarget(url, ORIGIN)).toEqual({ path: url.replace(ORIGIN, '') })
  })

  it.each([
    ['https://other.example/routes/12', 'https://other.example/routes/12'],
    ['//other.example/routes/12', 'https://other.example/routes/12'],
    ['http://other.example/', 'http://other.example/'],
    ['/help/faq', `${ORIGIN}/help/faq`],
    ['/routes/12/edit', `${ORIGIN}/routes/12/edit`],
    ['/help/routes/12', `${ORIGIN}/help/routes/12`],
    ['mailto:a@b.example', 'mailto:a@b.example'],
    ['tel:+491', 'tel:+491'],
  ])('opens %s outside', (url, href) => {
    expect(linkTarget(url, ORIGIN)).toEqual({ url: href })
  })

  it.each(['javascript:alert(1)', 'java\nscript:alert(1)', 'rocks.grnyte:x', 'file:///etc/hosts', 'http://', '#top'])(
    'opens %s nowhere',
    (url) => {
      expect(linkTarget(url, ORIGIN)).toBeUndefined()
    },
  )
})
