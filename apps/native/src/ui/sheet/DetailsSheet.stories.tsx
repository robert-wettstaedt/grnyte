import { toSheetNav } from '@grnyte/shared/navigation/siblings'
import type { Meta, StoryObj } from '@storybook/react-native'
import { ScrollView, View } from 'react-native'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { SiblingPill } from '../../siblings/SiblingPill'
import { LinkRow } from '../kind/LinkRow'
import { DetailsSheet } from './DetailsSheet'

const nothing = () => undefined
const rows = (count: number) => (padding: number) => (
  <ScrollView contentContainerStyle={{ paddingBottom: padding }}>
    {Array.from({ length: count }, (_, index) => (
      <LinkRow
        detail="Route"
        icon="route"
        key={index}
        name={`Row ${index + 1}`}
        onPress={nothing}
        testID={`row-${index}`}
      />
    ))}
  </ScrollView>
)

const meta = {
  args: {
    // A picture of 4:3, whose edges show how it is fitted.
    above: (box) => (
      <View style={[box, { alignItems: 'center', justifyContent: 'center' }]}>
        <View style={{ aspectRatio: 4 / 3, backgroundColor: '#c43c75', maxHeight: '100%', width: '100%' }} />
      </View>
    ),
    aspect: 4 / 3,
    children: rows(4),
  },
  component: DetailsSheet,
  decorators: [
    (Story) => (
      <GestureHandlerRootView style={{ backgroundColor: '#000', flex: 1 }}>
        <Story />
      </GestureHandlerRootView>
    ),
  ],
} satisfies Meta<typeof DetailsSheet>
export default meta

type Story = StoryObj<typeof meta>

/** Drag the header, or press the handle. In a wide or low window it is the panel. */
export const Short: Story = {}
export const LongList: Story = { args: { children: rows(30) } }
export const TallPicture: Story = {
  args: {
    above: (box) => (
      <View style={[box, { alignItems: 'center', justifyContent: 'center' }]}>
        <View style={{ aspectRatio: 1 / 2, backgroundColor: '#c43c75', height: '100%', maxWidth: '100%' }} />
      </View>
    ),
    aspect: 1 / 2,
  },
}
const nav = toSheetNav(
  [1, 2, 3].map((id) => ({ id, name: `Topo ${id}` })),
  2,
  () => '/',
)
const floating = (gone: boolean) => <SiblingPill dark hidden={gone} nav={nav} onStep={() => undefined} />
/** The bar never covers the picture or a row, in a low window either. */
export const WithBar: Story = { args: { children: rows(30), floating } }
export const TallPictureWithBar: Story = { args: { ...TallPicture.args, children: rows(30), floating } }
