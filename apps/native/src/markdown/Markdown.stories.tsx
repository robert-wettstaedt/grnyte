import type { Meta, StoryObj } from '@storybook/react-native'
import { Markdown } from './Markdown'
import { withNames } from './names/withNames.fixture'
import { onPage } from './text/onPage'

const meta = {
  args: { markdown: '!routes:12! (6A) on !blocks:3! in !areas:1!, says !users:7!. Not here yet: !routes:99!.' },
  component: Markdown,
  decorators: [...onPage, withNames],
} satisfies Meta<typeof Markdown>
export default meta

type Story = StoryObj<typeof meta>

export const NamedFromTheDevice: Story = {}
export const Preview: Story = { args: { preview: true } }
