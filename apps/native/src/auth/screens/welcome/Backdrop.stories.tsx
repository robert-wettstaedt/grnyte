import type { Meta, StoryObj } from '@storybook/react-native'
import { useSharedValue } from 'react-native-reanimated'
import { Backdrop } from './Backdrop'
import { LAYOUTS } from './fixture'
import type { Layout } from './place'
import { knock, NO_KNOCKS } from './rock/knocks'
import { SETTLED } from './timeline'

/** The rings of a phone's page at one moment: the rock pulled aside, or `since` seconds after a knock. */
function Touched({ since, x = 0, y = 0 }: { since?: number; x?: number; y?: number }) {
  return (
    <Backdrop
      knocks={useSharedValue(since == null ? NO_KNOCKS : knock(NO_KNOCKS, SETTLED - since))}
      layout={useSharedValue<Layout>(LAYOUTS.phone)}
      rock={useSharedValue({ x, y })}
      scroll={useSharedValue(0)}
      size={132}
      time={useSharedValue(SETTLED)}
    />
  )
}

const meta = { component: Touched } satisfies Meta<typeof Touched>
export default meta

type Story = StoryObj<typeof meta>

export const AtRest: Story = {}

/** The rings' summit follows the rock. */
export const PulledAside: Story = { args: { x: 80, y: 60 } }

/** A knock's bright lines, halfway out. */
export const WaveOfAKnock: Story = { args: { since: 0.4 } }
