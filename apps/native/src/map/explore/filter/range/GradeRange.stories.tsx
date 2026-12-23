import type { GradingScale } from '@grnyte/shared/entities/guidebook/grade/label'
import type { Meta, StoryObj } from '@storybook/react-native'
import { useState } from 'react'
import { COUNTS, GRADES } from '../fixture'
import { GradeRange } from './GradeRange'

function Field({
  counts = COUNTS,
  scale = 'FB',
  start,
}: {
  counts?: null | typeof COUNTS
  scale?: GradingScale
  start?: [number, number]
}) {
  const [value, setValue] = useState<[number, number]>(start ?? [0, GRADES.length - 1])
  return (
    <GradeRange countByGrade={counts ?? undefined} grades={GRADES} onChange={setValue} scale={scale} value={value} />
  )
}

const meta = { component: Field } satisfies Meta<typeof Field>
export default meta
type Story = StoryObj<typeof meta>

export const Whole: Story = {}
export const Narrowed: Story = { args: { start: [3, 7] } }
export const VScale: Story = { args: { scale: 'V' } }
/** Both thumbs at the end: the lower one can still be taken. */
export const AtTheEnd: Story = { args: { start: [GRADES.length - 1, GRADES.length - 1] } }
export const CountsNotKnown: Story = { args: { counts: null } }
export const NoRoutes: Story = { args: { counts: new Map() } }
