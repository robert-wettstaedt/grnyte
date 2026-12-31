import type { Meta, StoryObj } from '@storybook/react-native'
import { ScrollView } from 'react-native'
import { gradesOf } from '../../../../route/gradesOf.fixture'
import type { Result } from '../find'
import { ResultList } from './ResultList'

const RESULTS: Result[] = [
  { id: 2, kind: 'sector', name: 'Egg', score: 100, where: 'Chironico' },
  { id: 1, kind: 'block', name: 'Egg', score: 100, where: 'Paese' },
  { blockFk: 1, gradeFk: 20, id: 2, kind: 'route', name: 'Egg Dyno Sit', rating: 3, score: 80, where: 'Paese, Egg' },
  { blockFk: 1, gradeFk: 16, id: 1, kind: 'route', name: 'Egg Dyno', rating: 1, score: 80, where: 'Paese, Egg' },
  { blockFk: 3, gradeFk: 9, id: 4, kind: 'route', name: 'Legging', rating: null, score: 40, where: 'Egg, Über' },
  { id: 2, kind: 'block', name: 'Block 2', score: 0, where: 'Paese' },
  { blockFk: 2, gradeFk: null, id: 3, kind: 'route', name: null, rating: null, score: 0, where: 'Paese, Block 2' },
]
const GRADES: Record<number, string> = { 9: '5C', 16: '7A', 20: '7C' }

const meta = {
  args: {
    gradeOf: gradesOf(GRADES),
    onOpen: () => undefined,
    query: 'egg',
    results: RESULTS,
    state: 'results',
    types: new Map([[2, 'flash']]),
  },
  component: ResultList,
  decorators: [
    (Story) => (
      <ScrollView>
        <Story />
      </ScrollView>
    ),
  ],
} satisfies Meta<typeof ResultList>
export default meta
type Story = StoryObj<typeof meta>

export const Found: Story = {}
export const NothingFound: Story = { args: { results: [], state: 'none' } }
export const NothingFoundTypingOn: Story = { args: { pending: true, results: [], state: 'none' } }
export const StillLoading: Story = { args: { results: [], state: 'syncing' } }
export const Waiting: Story = { args: { results: [], state: 'waiting' } }
export const MoreThanShown: Story = {
  args: {
    results: Array.from({ length: 63 }, (_, id) => ({ ...RESULTS[3], id, name: `Egg Dyno ${id + 1}` })),
  },
}
/** The next answer is awaited: the rows that fill the window, and no more until it is there. */
export const MoreThanShownTypingOn: Story = { args: { ...MoreThanShown.args, pending: true } }
