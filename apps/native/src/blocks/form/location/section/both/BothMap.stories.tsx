import type { Meta, StoryObj } from '@storybook/react-native'
import { useState } from 'react'
import { Button, View } from 'react-native'
import { withMedia } from '../../../../../media/stories.fixture'
import { BothMap } from './BothMap'

const MINE = { estimated: false, lat: 47.9959, long: 7.8522 }
const THEIRS = { estimated: false, lat: 47.99615, long: 7.85355 }

const meta = {
  args: { mine: MINE, names: { mine: 'Mine', theirs: 'Anna' }, side: 'mine', theirs: THEIRS },
  component: BothMap,
  decorators: [withMedia],
  render: function Render(args) {
    const [side, setSide] = useState(args.side)
    return (
      <View style={{ gap: 16 }}>
        <BothMap {...args} side={side} />
        <Button onPress={() => setSide(side === 'mine' ? 'theirs' : 'mine')} title="Switch" />
      </View>
    )
  },
} satisfies Meta<typeof BothMap>
export default meta
type Story = StoryObj<typeof meta>

export const Mine: Story = {}
export const Theirs: Story = { args: { side: 'theirs' } }
/** Four metres: the marks overlap, the names do not. */
export const CloseTogether: Story = { args: { theirs: { ...MINE, lat: 47.995936 } } }
/** A hundred kilometres. */
export const FarApart: Story = { args: { theirs: { ...THEIRS, lat: 48.85, long: 8.25 } } }
/** One is a rough guess, on the same spot. */
export const OneSpot: Story = { args: { theirs: { ...MINE, estimated: true } } }
export const LongName: Story = { args: { names: { mine: 'Mine', theirs: 'annemarie-hinterwaldner-oberhuber' } } }
