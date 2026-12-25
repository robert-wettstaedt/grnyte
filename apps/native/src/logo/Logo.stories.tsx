import type { Meta, StoryObj } from '@storybook/react-native'
import { useSharedValue } from 'react-native-reanimated'
import { Logo } from './Logo'

/** The logo at one moment of the welcome page's entrance, in seconds. */
function At({ size, time }: { size: number; time: number }) {
  return <Logo size={size} time={useSharedValue(time)} />
}

const meta = { args: { size: 132, time: 12 }, component: At } satisfies Meta<typeof At>
export default meta

type Story = StoryObj<typeof meta>

export const AtRest: Story = {}

export const AtTheStart: Story = { args: { time: 0 } }

/** The light is on the first face, and the second begins to brighten. */
export const FirstFaceLit: Story = { args: { time: 0.56 } }

export const Small: Story = { args: { size: 76 } }
