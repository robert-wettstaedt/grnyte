import { DASH } from '@grnyte/shared/entities/guidebook/grade/label'
import type { Meta, StoryObj } from '@storybook/react-native'
import { TopoRouteRow } from './TopoRouteRow'

const meta = {
  args: {
    grade: '6A',
    gradeFk: 9,
    marked: false,
    name: 'Arc of the roof',
    number: 2,
    onDetails: () => undefined,
    onMap: () => undefined,
    onPress: () => undefined,
    separated: true,
  },
  component: TopoRouteRow,
} satisfies Meta<typeof TopoRouteRow>
export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const Marked: Story = { args: { marked: true } }
export const Flashed: Story = { args: { type: 'flash' } }
export const Ungraded: Story = { args: { grade: DASH, gradeFk: undefined } }
export const Hard: Story = { args: { grade: '8A', gradeFk: 20, number: 12 } }
export const LongName: Story = { args: { name: 'A name that is long enough to need a second line on a phone' } }
