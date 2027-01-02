import type { Meta, StoryObj } from '@storybook/react-native'
import { Button, View } from 'react-native'
import { PlacePicker, type PlacePickerProps } from './PlacePicker'
import { DEEP, MANY, useDemo } from './stories.fixture'

/** Walks the fixture's guidebook. `args` replace what the story fixes. */
function Walked({ path, query, ...fixed }: Partial<PlacePickerProps>) {
  const { props, setPath } = useDemo({ path, query })
  return (
    <View style={{ flex: 1 }}>
      <PlacePicker {...props} {...fixed} />
      {/* The caller changes the level without a press: the rows are there at once. */}
      <Button onPress={() => setPath(DEEP)} testID="setLevel" title="Set the level" />
    </View>
  )
}

const meta = {
  component: PlacePicker,
  parameters: { layout: 'fullscreen' },
  render: (args) => <Walked {...args} />,
} satisfies Meta<typeof PlacePicker>
export default meta

type Story = StoryObj<Partial<PlacePickerProps>>

export const Level: Story = {}
export const DeepPath: Story = { args: { path: DEEP } }
export const NeighboursFirst: Story = {
  args: {
    intro: 'Moss Wall at the waterfall will be merged into the sector you pick.',
    pinned: [
      { id: 4, kind: 'sector', title: 'Moss Wall' },
      { id: 5, kind: 'sector', title: 'Behind the waterfall' },
    ],
    pinnedLabel: 'Next to it',
  },
}
export const SearchWithHits: Story = { args: { query: 'moss' } }
export const SearchWithoutHits: Story = { args: { query: 'granite' } }
export const Loading: Story = { args: { items: [], settled: false } }
export const EmptyLevel: Story = { args: { items: [] } }
export const EmptyWithoutLevels: Story = { args: { items: [], onJump: undefined } }
export const Many: Story = { args: { items: MANY } }
