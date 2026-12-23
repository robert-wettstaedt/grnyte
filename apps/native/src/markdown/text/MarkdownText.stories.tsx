import type { Meta, StoryObj } from '@storybook/react-native'
import { MarkdownText } from './MarkdownText'
import { onPage } from './onPage'
import { GRADES, SAMPLES } from './samples'

const meta = {
  args: { grades: GRADES, markdown: SAMPLES.basic },
  component: MarkdownText,
  decorators: onPage,
} satisfies Meta<typeof MarkdownText>
export default meta

type Story = StoryObj<typeof meta>

export const Basic: Story = {}
export const GitHubFlavoured: Story = { args: { markdown: SAMPLES.gfm } }
export const Grades: Story = { args: { markdown: SAMPLES.grades } }
/** In a heading, at the end of a line, and right below each other. */
export const GradesInLines: Story = {
  args: {
    markdown:
      '# A 7A heading\n\nA line of plain words so long that the badge FB 9A+ has to wrap, then\\\n6A\\\n7A\\\nV17 below each other.\n\n- 6A in a list\n- **7A in bold**\n\n> 6A in a quote',
  },
}
export const References: Story = { args: { markdown: SAMPLES.refs } }
export const Unsafe: Story = { args: { markdown: SAMPLES.unsafe } }
export const Images: Story = {
  args: {
    markdown:
      'Before ![a tiny square](https://reactnative.dev/img/tiny_logo.png) after.\n\n![words of an image that is gone](https://grnyte.invalid/a.png)',
  },
}
export const WideTable: Story = {
  args: {
    markdown:
      '| Route | Grade | Beta |\n|---|:-:|---|\n| Riss | 6A | Left hand high into the pocket, then a long move right to the edge |\n| Kante | 7A | Short |',
  },
}
export const Headings: Story = {
  args: { markdown: '# One\n\n## Two\n\n### Three\n\n#### Four\n\n##### Five\n\n###### Six' },
}
export const Preview: Story = {
  args: { markdown: `${SAMPLES.refs}\n\n6A, ${SAMPLES.basic}`, preview: true },
}
/** A few thousand characters that would be a tower of views or a huge grid. */
export const Hostile: Story = {
  args: {
    markdown: `[![](https://a.example/1.jpg)](https://a.example)\n\n${'a|'.repeat(300)}\n${'-|'.repeat(300)}\n${'b\n'.repeat(300)}\n${'>'.repeat(4000)}deep\n\n${'- '.repeat(4000)}deeper`,
  },
}
