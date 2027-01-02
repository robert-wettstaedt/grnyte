import type { Meta, StoryObj } from '@storybook/react-native'
import { nothing } from '../../auth/story.harness'
import { withCard, withPage } from '../../feed/card/withCard.fixture'
import { InboxAbout } from './InboxAbout'
import { ABOUT, GRADE_OF } from './stories.fixture'

const meta = {
  args: { about: ABOUT.route, gradeOf: GRADE_OF, onOpen: nothing },
  component: InboxAbout,
  decorators: [withCard, withPage],
} satisfies Meta<typeof InboxAbout>
export default meta
type Story = StoryObj<typeof meta>

export const Route: Story = {}
export const Block: Story = { args: { about: ABOUT.block } }
export const Area: Story = { args: { about: ABOUT.area } }
export const Sector: Story = { args: { about: ABOUT.sector } }
export const Ascent: Story = { args: { about: ABOUT.ascent } }
export const RouteGone: Story = { args: { about: { entity: undefined, ref: ABOUT.route.ref } } }
export const AscentGone: Story = { args: { about: { entity: undefined, ref: ABOUT.ascent.ref } } }
