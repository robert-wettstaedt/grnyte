import type { Meta, StoryObj } from '@storybook/react-native'
import type { Table } from 'mdast'
import { useMarkdownLook } from '../look'
import { onPage } from '../onPage'
import { markdownTree } from '../tree'
import { TableBlock } from './TableBlock'

const meta = { component: TableBlock, decorators: onPage } satisfies Meta<typeof TableBlock>
export default meta

export const ShortRow: StoryObj = {
  render: function Render() {
    const [table] = markdownTree('| Route | Beta |\n|---|--:|\n| Riss | Left |\n| Kante |', [], false).blocks
    return <TableBlock look={useMarkdownLook()} node={table as Table} />
  },
}
