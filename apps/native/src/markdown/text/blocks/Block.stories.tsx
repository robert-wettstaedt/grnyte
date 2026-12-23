import type { Meta, StoryObj } from '@storybook/react-native'
import { useMarkdownLook } from '../look'
import { onPage } from '../onPage'
import { markdownTree } from '../tree'
import { Block } from './Block'

const meta = { component: Block, decorators: onPage } satisfies Meta<typeof Block>
export default meta

const draws = (markdown: string): StoryObj => ({
  render: function Render() {
    return <Block look={useMarkdownLook()} node={markdownTree(markdown, [], false).blocks[0]} />
  },
})

export const Quote = draws('> A quote\n>\n> > with another in it')
export const Code = draws('```\nlet a = 1\n```')
export const Heading = draws('## A heading')
export const NumberedList = draws('3. third\n4. fourth\n   - nested')
export const Rule = draws('---')
