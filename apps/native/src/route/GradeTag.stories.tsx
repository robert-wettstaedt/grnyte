import { DASH } from '@grnyte/shared/entities/guidebook/grade/label'
import type { Meta, StoryObj } from '@storybook/react-native'
import { GradeTag } from './GradeTag'

const meta = { args: { gradeId: 16, label: '7A' }, component: GradeTag } satisfies Meta<typeof GradeTag>
export default meta
type Story = StoryObj<typeof meta>

export const Hard: Story = {}
export const Easy: Story = { args: { gradeId: 3, label: '4A' } }
export const Ungraded: Story = { args: { gradeId: undefined, label: DASH } }
