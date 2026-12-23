import type { Meta, StoryObj } from '@storybook/react-native'
import { useMarkdownLook } from '../look'
import { onPage } from '../onPage'
import { Picture } from './Picture'

const meta = { component: Picture, decorators: onPage } satisfies Meta<typeof Picture>
export default meta

const draws = (url: string): StoryObj => ({
  render: function Render() {
    return <Picture alt="The words of the image" look={useMarkdownLook()} url={url} />
  },
})

export const Loaded = draws('https://reactnative.dev/img/tiny_logo.png')
export const Gone = draws('https://grnyte.invalid/a.png')
export const Refused = draws('data:image/png;base64,AA')
