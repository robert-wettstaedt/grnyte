import { DASH } from '@grnyte/shared/entities/guidebook/grade/label'
import type { Meta, StoryObj } from '@storybook/react-native'
import { RouteLine } from './RouteLine'

const meta = {
  args: { grade: '8A', gradeFk: 21, name: 'Karma', rating: 2 },
  component: RouteLine,
} satisfies Meta<typeof RouteLine>

export default meta
type Story = StoryObj<typeof meta>

export const Rated: Story = {}
export const LongName: Story = { args: { name: 'Der lange Weg zum Donaudampfschifffahrtskapitän, Sitzstart links' } }
export const Unnamed: Story = { args: { name: '' } }
export const Ungraded: Story = { args: { grade: DASH, gradeFk: null } }
export const Unrated: Story = { args: { rating: null } }
/** Before the grades have arrived: as high as with its badge. */
export const Waiting: Story = { args: { grade: undefined } }
