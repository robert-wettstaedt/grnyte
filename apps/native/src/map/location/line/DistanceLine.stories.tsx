import type { Meta, StoryObj } from '@storybook/react-native'
import { useState } from 'react'
import { Button, View } from 'react-native'
import { ThemedText } from '../../../theme/ThemedText'
import { DistanceLine } from './DistanceLine'
import type { Line } from './line'
import { wordsOf } from './words'

const nothing = () => undefined

interface SampleProps {
  line: Line
  waiting?: boolean
}

const meta = {
  render: ({ line, waiting = false }) => (
    <View>
      <DistanceLine {...wordsOf(line, waiting, false)} onAsk={nothing} />
      <ThemedText style={{ padding: 16 }}>What stands below the line</ThemedText>
    </View>
  ),
} satisfies Meta<SampleProps>
export default meta

type Story = StoryObj<SampleProps>

export const Away: Story = { args: { line: { kind: 'away', metres: 350 } } }
export const Here: Story = { args: { line: { kind: 'here' } } }
export const Ask: Story = { args: { line: { kind: 'ask' } } }
export const Waiting: Story = { args: { line: { kind: 'ask' }, waiting: true } }
export const None: Story = { args: { line: { kind: 'none' } } }
export const Far: Story = { args: { line: { kind: 'away', metres: 1_234_500 } } }

const STEPS: Required<SampleProps>[] = [
  { line: { kind: 'ask' }, waiting: false },
  { line: { kind: 'ask' }, waiting: true },
  { line: { kind: 'away', metres: 350 }, waiting: false },
  { line: { kind: 'away', metres: 340 }, waiting: false },
  { line: { kind: 'none' }, waiting: false },
]

/** Each press is the next state, to see how one becomes the other. */
function Steps() {
  const [step, setStep] = useState(0)
  const { line, waiting } = STEPS[step % STEPS.length]
  return (
    <View>
      <DistanceLine {...wordsOf(line, waiting, false)} onAsk={nothing} />
      <Button onPress={() => setStep(step + 1)} title="Next state" />
    </View>
  )
}

export const Changing: StoryObj = { render: () => <Steps /> }
