import type { Meta, StoryObj } from '@storybook/react-native'
import type { TableRow } from 'mdast'
import { useMarkdownLook } from '../look'
import { onPage } from '../onPage'
import { TableLine } from './TableLine'

const meta = { component: TableLine, decorators: onPage } satisfies Meta<typeof TableLine>
export default meta

const row: TableRow = {
  children: [{ children: [{ type: 'text', value: 'Riss' }], type: 'tableCell' }],
  type: 'tableRow',
}
const draws = (index: number): StoryObj => ({
  render: function Render() {
    return <TableLine align={['left']} columns={[120, 120]} index={index} look={useMarkdownLook()} row={row} />
  },
})

export const Header = draws(0)
export const RowWithoutItsLastCell = draws(1)
