import type { Meta, StoryObj } from '@storybook/react-native'
import { SheetHeader } from './SheetHeader'

const meta = {
  args: { facts: '12 routes', onClose: () => undefined, title: 'Roof' },
  component: SheetHeader,
} satisfies Meta<typeof SheetHeader>
export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const Sector: Story = { args: { facts: '96 routes', kind: { icon: 'area', word: 'Sector' }, title: 'Paese' } }
export const Loading: Story = { args: { facts: undefined, title: undefined } }
export const Gone: Story = { args: { facts: '', title: 'Block not found' } }
export const LongName: Story = {
  args: { title: 'The boulders above the old quarry on the far side of the river, upper row' },
}
