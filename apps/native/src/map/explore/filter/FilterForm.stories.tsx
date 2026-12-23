import type { ParsedRouteFilter } from '@grnyte/shared/map/explore/filter'
import type { Meta, StoryObj } from '@storybook/react-native'
import { useState, type ComponentProps } from 'react'
import { NO_FILTER } from '../state'
import type { GradeBounds } from './draft'
import { FilterForm } from './FilterForm'
import { COUNTS, GRADES } from './fixture'

const total = [...COUNTS.values()].reduce((sum, count) => sum + count, 0)
const options = {
  firstAscensionists: Array.from({ length: 12 }, (_, i) => ({ ids: [i], name: `Climber ${i}`, userFk: undefined })),
  grades: GRADES,
  scale: 'FB' as const,
  tags: ['SD', 'benchmark', 'high', 'project'],
}

interface Props extends Partial<Pick<ComponentProps<typeof FilterForm>, 'options' | 'totals'>> {
  start?: ParsedRouteFilter
  startRange?: GradeBounds
}

function Form({ start = NO_FILTER, startRange = {}, ...props }: Props) {
  const [draft, setDraft] = useState(start)
  const [range, setRange] = useState(startRange)
  return (
    <FilterForm
      draft={draft}
      onChange={setDraft}
      onClimbers={() => undefined}
      onRange={setRange}
      onTags={() => undefined}
      options={options}
      range={range}
      {...props}
    />
  )
}

const meta = { args: { totals: { countByGrade: COUNTS, total } }, component: Form } satisfies Meta<typeof Form>
export default meta
type Story = StoryObj<typeof meta>

export const NoFilter: Story = {}
export const EveryFilter: Story = {
  args: {
    start: {
      ascentStatus: 'todo',
      favoritesOnly: true,
      filter: { firstAscensionists: [1, 2], hasTopo: true, minRating: 2, tags: ['SD'] },
    },
    startRange: { maxGrade: 11, minGrade: 6 },
  },
}
export const CountNotKnown: Story = { args: { totals: undefined } }
/** Nothing to choose a climber or tag from. */
export const NewRegion: Story = {
  args: { options: { ...options, firstAscensionists: [], tags: [] }, totals: { countByGrade: new Map(), total: 0 } },
}
