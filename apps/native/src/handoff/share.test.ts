import { expect, it } from 'vitest'
import { shareContent } from './share'

const LINK = 'https://grnyte.example/blocks/7'

it('hands iOS the link as a url, which its share sheet previews', () => {
  expect(shareContent('ios', LINK)).toEqual({ url: LINK })
})

it('hands Android the link as the message, since its share ignores a url', () => {
  expect(shareContent('android', LINK)).toEqual({ message: LINK })
})
