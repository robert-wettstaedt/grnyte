import { DASH } from '@grnyte/shared/entities/guidebook/grade/label'
import type { Meta, StoryObj } from '@storybook/react-native'
import { ResultRow } from './ResultRow'

const meta = {
  args: {
    grade: '7A',
    onPress: () => undefined,
    result: {
      blockFk: 1,
      gradeFk: 16,
      id: 1,
      kind: 'route',
      name: 'Egg Dyno',
      rating: 2,
      score: 80,
      where: 'Paese, Egg',
    },
  },
  component: ResultRow,
} satisfies Meta<typeof ResultRow>
export default meta
type Story = StoryObj<typeof meta>

export const Route: Story = {}
export const RouteFlashed: Story = { args: { type: 'flash' } }
export const RouteNotRated: Story = { args: { result: { ...meta.args.result, rating: null } } }
export const RouteWithoutGrade: Story = { args: { grade: DASH, result: { ...meta.args.result, gradeFk: null } } }
export const RouteWithoutName: Story = { args: { result: { ...meta.args.result, name: null } } }
export const Block: Story = { args: { result: { id: 1, kind: 'block', name: 'Egg', score: 100, where: 'Paese' } } }
export const Sector: Story = {
  args: { result: { id: 2, kind: 'sector', name: 'Paese', score: 100, where: 'Chironico' } },
}
export const Area: Story = { args: { result: { id: 3, kind: 'area', name: 'Chironico', score: 100, where: '' } } }
export const LongNames: Story = {
  args: {
    result: {
      ...meta.args.result,
      name: 'Die sehr lange Kante am nördlichen Ende des Sektors, Sitzstart links',
      where: 'Tessin, Chironico, Paese oberhalb der Strasse, Der grosse Block am Bach',
    },
  },
}
