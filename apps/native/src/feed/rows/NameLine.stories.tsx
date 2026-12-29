import type { Meta, StoryObj } from '@storybook/react-native'
import { View } from 'react-native'
import { nothing } from '../../auth/story.harness'
import { GROUP } from '../../ui/group'
import { NameLine } from './NameLine'

const meta = {
  args: { entity: { gradeFk: 16, name: 'Riss', rating: 2 }, gradeOf: () => '7A' },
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
export const Ungraded: Story = { args: { entity: { name: 'Riss', rating: 2 } } }
export const Unrated: Story = { args: { entity: { gradeFk: 16, name: 'Riss' } } }
export const Link: Story = { args: { onPress: nothing } }
export const Waiting: Story = { args: { detail: 'Chironico, Nordblock', waiting: true } }
export const LongName: Story = {
  args: { entity: { gradeFk: 16, name: 'Die sehr lange Kante am nördlichen Ende des Sektors', rating: 2 } },
}
export const Unnamed: Story = { args: { entity: { name: '' } } }
export const Gone: Story = { args: { entity: undefined } }
