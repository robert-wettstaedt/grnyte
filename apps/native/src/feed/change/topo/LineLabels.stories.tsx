import type { Meta, StoryObj } from '@storybook/react-native'
import { View } from 'react-native'
import { LineLabels } from './LineLabels'

const meta = {
  args: {
    labels: [
      { look: 'added', text: 'Drew Platte' },
      { look: 'redrawn', text: 'Redrew Rampe' },
      { look: 'removed', text: 'Erased Kante' },
    ],
  },
  component: LineLabels,
  decorators: [
    (Story) => (
      <View style={{ padding: 16 }}>
        <Story />
      </View>
    ),
  ],
} satisfies Meta<typeof LineLabels>
export default meta
type Story = StoryObj<typeof meta>

export const EachLook: Story = {}
/** A photo that was replaced together with its lines. */
export const WithPhoto: Story = { args: { labels: [{ text: 'Photo replaced' }, ...meta.args.labels] } }
export const LongName: Story = {
  args: { labels: [{ look: 'added', text: 'Drew The long way around the overhanging arete from the left' }] },
}
