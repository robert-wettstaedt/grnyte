import type { Meta, StoryObj } from '@storybook/react-native'
import { useState, type ComponentProps } from 'react'
import { ScrollView, View } from 'react-native'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { ActionButton } from '../../auth/ui/ActionButton'
import { FONT_LADDER } from '../../forms/fields/grade/fixture'
import { m } from '../../paraglide/messages'
import { GROUP, groupRow, useGroupColors } from '../../ui/group'
import { GroupPage } from '../../ui/group.fixture'
import { columnsOf } from './columns'
import { PYRAMID } from './fixture'
import { GradeBars } from './GradeBars'

type ChartProps = ComponentProps<typeof GradeBars> & {
  /** Put on a page that scrolls, with a button that shows the next ones. */
  steps?: ComponentProps<typeof GradeBars>['columns'][]
}

function Chart({ columns, selected: start, steps, ...props }: ChartProps) {
  const [selected, setSelected] = useState(start)
  const [step, setStep] = useState(0)
  const { group } = useGroupColors()
  const chart = (
    <View style={[groupRow(true, true), { backgroundColor: group, padding: GROUP.padding }]}>
      <GradeBars
        {...props}
        columns={steps?.[step] ?? columns}
        onSelect={(column) => setSelected(column?.id)}
        selected={selected}
      />
    </View>
  )
  if (!steps) return chart
  return (
    <GestureHandlerRootView>
      <ScrollView contentContainerStyle={{ gap: 24, height: 1600 }}>
        {chart}
        <ActionButton label="Next" onPress={() => setStep((step + 1) % steps.length)} testID="next" />
      </ScrollView>
    </GestureHandlerRootView>
  )
}

const meta = {
  args: {
    columns: columnsOf(FONT_LADDER, 'FB', PYRAMID),
    onSelect: () => undefined,
    words: (count: number) => m.routes_routesCount({ count }),
  },
  component: GradeBars,
  decorators: [
    (Story) => (
      <GroupPage>
        <Story />
      </GroupPage>
    ),
  ],
  render: (args) => <Chart {...args} />,
} satisfies Meta<ChartProps>
export default meta

type Story = StoryObj<typeof meta>

const columns = (from: number, ...counts: number[]) =>
  columnsOf(FONT_LADDER, 'FB', new Map(counts.map((count, i) => [FONT_LADDER[from + i].id, count])))

/** Not every number and grade has room. */
export const WholeScale: Story = {}
export const WholeScaleV: Story = { args: { columns: columnsOf(FONT_LADDER, 'V', PYRAMID) } }
/** Its own number and grade show, and those too close to it go. */
export const WholeScaleSelected: Story = { args: { selected: FONT_LADDER[8].id } }
export const Typical: Story = { args: { columns: columns(3, 4, 12, 30, 18, 44, 20, 9, 5, 7, 3, 1) } }
export const Selected: Story = { args: { ...Typical.args, selected: FONT_LADDER[7].id } }
export const FewGrades: Story = { args: { columns: columns(5, 9, 4, 1) } }
export const OneGrade: Story = { args: { columns: columns(6, 12) } }
export const Gap: Story = { args: { columns: columns(4, 6, 9, 3, 0, 0, 0, 0, 2, 1) } }
export const Loading: Story = { args: { loading: true } }
/** A count grows, the range grows at both ends, and shrinks to a few. */
export const Changing: Story = {
  args: {
    steps: [
      columns(5, 9, 4, 1, 2, 1, 3),
      columns(5, 9, 12, 1, 2, 1, 3),
      columns(2, 2, 5, 7, 9, 12, 1, 2, 1, 3, 0, 1),
      columns(5, 9, 4, 1),
    ],
  },
}
