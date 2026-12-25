import type { Meta, StoryObj } from '@storybook/react-native'
import { nothing } from '../../story.harness'
import { SETTLED } from './timeline'
import { useClock } from './useClock'
import { WelcomeScreen } from './WelcomeScreen'

/** The page with a clock of its own, as its route gives it one: it stands at `from` and, unless `still`, runs from there. */
function Clocked({ endedByItself, from, still = false }: { endedByItself?: boolean; from: number; still?: boolean }) {
  const { begin, time } = useClock(from, !still)
  return (
    <WelcomeScreen
      clock={time}
      endedByItself={endedByItself}
      onCreateAccount={nothing}
      onLayoutKnown={begin}
      onSignIn={nothing}
    />
  )
}

const meta = { args: { from: SETTLED }, component: Clocked } satisfies Meta<typeof Clocked>

export default meta

type Story = StoryObj<typeof meta>

/** At rest: only the rings move. */
export const Welcome: Story = {}

export const SessionEnded: Story = { args: { endedByItself: true } }

/** The entrance as a start without a session plays it. */
export const Entrance: Story = { args: { from: 0 } }

/** The entrance's first frame: the logo at its start, on a plain ground. */
export const AtTheStart: Story = { args: { from: 0, still: true } }

export const WaveOnItsWay: Story = { args: { from: 0.6, still: true } }

export const NameHalfRisen: Story = { args: { from: 0.9, still: true } }
