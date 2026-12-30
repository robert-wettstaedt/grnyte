import type { Meta, StoryObj } from '@storybook/react-native'
import { View } from 'react-native'
import { nothing } from '../../auth/story.harness'
import { gradesOf } from '../../route/gradesOf.fixture'
import { GROUP } from '../../ui/group'
import { NameLine } from './NameLine'

const RISS = { gradeFk: 16, name: 'Riss', rating: 2, routeId: 1 }

const meta = {
  args: { entity: RISS, gradeOf: gradesOf({ 16: '7A' }) },
  component: NameLine,
  decorators: [
    (Story) => (
      <View style={{ padding: GROUP.margin }}>
        <Story />
      </View>
    ),
  ],
} satisfies Meta<typeof NameLine>
export default meta
type Story = StoryObj<typeof meta>

export const Named: Story = {}
export const Detail: Story = { args: { detail: 'Nordblock, Chironico' } }
export const Ungraded: Story = { args: { entity: { ...RISS, gradeFk: undefined } } }
/** An area or a block. */
export const Place: Story = { args: { entity: { name: 'Nordblock' } } }
export const Unrated: Story = { args: { entity: { ...RISS, rating: undefined } } }
export const Link: Story = { args: { onPress: nothing } }
export const Waiting: Story = { args: { detail: 'Chironico, Nordblock', waiting: true } }
export const LongName: Story = {
  args: { entity: { ...RISS, name: 'Die sehr lange Kante am nördlichen Ende des Sektors' } },
}
export const Unnamed: Story = { args: { entity: { name: '' } } }
export const Gone: Story = { args: { entity: undefined } }
