import { DASH } from '@grnyte/shared/entities/guidebook/grade/label'
import type { Meta, StoryObj } from '@storybook/react-native'
import { RouteMarks } from './RouteMarks'

const meta = { args: { grade: '8A', gradeFk: 21, rating: 2 }, component: RouteMarks } satisfies Meta<typeof RouteMarks>
export default meta

type Story = StoryObj<typeof meta>

export const Graded: Story = {}
export const Ungraded: Story = { args: { grade: DASH, gradeFk: null } }
/** Before the grades have arrived. */
export const Waiting: Story = { args: { grade: undefined } }
export const Unrated: Story = { args: { rating: 0 } }
/** In a list about one climber. */
export const Climbed: Story = { args: { type: 'flash' } }
