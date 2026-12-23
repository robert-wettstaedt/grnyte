import { getReferences } from '@grnyte/shared/markdown/remark-references'
import type { Meta, StoryObj } from '@storybook/react-native'
import markdown from '../Markdown.stories'
import { GRADES } from '../text/samples'
import { NamedMarkdown } from './NamedMarkdown'

const text = markdown.args.markdown

const meta = {
  args: { grades: GRADES, ids: getReferences(text), markdown: text },
  component: NamedMarkdown,
  decorators: markdown.decorators,
} satisfies Meta<typeof NamedMarkdown>
export default meta

export const FoundAndArriving: StoryObj<typeof meta> = {}
