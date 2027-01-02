import type { Meta, StoryObj } from '@storybook/react-native'
import { TypeBadge } from '../../ascents/row/TypeBadge'
import { nothing } from '../../auth/story.harness'
import { gradesOf } from '../../route/gradesOf.fixture'
import { withCard, withPage } from '../card/withCard.fixture'
import type { FeedEntity } from '../rows/entity'
import { PlaceLink } from './PlaceLink'
import type { Place } from './rules'

const place = (type: 'area' | 'block' | 'route', entity: FeedEntity): Place => ({ entity, ref: { id: '1', type } })
const riss = place('route', { gradeFk: 13, name: 'Riss', rating: 2, routeId: 1 })

const meta = {
  args: { gradeOf: gradesOf({ 13: '6B' }), onOpen: nothing, place: riss, where: 'Paese, Nordblock' },
  component: PlaceLink,
  decorators: [withCard, withPage],
} satisfies Meta<typeof PlaceLink>
export default meta
type Story = StoryObj<typeof meta>

export const Route: Story = {}
export const WithoutWhere: Story = { args: { where: '' } }
export const Area: Story = { args: { place: place('area', { name: 'Chironico' }), where: 'Tessin' } }
/** Another picture at the start, and its own words for a screen reader. */
export const Leading: Story = {
  args: { label: 'Riss, Flashed, Paese, Nordblock', leading: <TypeBadge type="flash" /> },
}
