import type { Meta, StoryObj } from '@storybook/react-native'
import { useState } from 'react'
import { Button, View } from 'react-native'
import type { AscentType } from '../../ascents/types'
import { RouteMarks } from './RouteMarks'
import { TypeMark } from './TypeMark'

const STATES = [undefined, 'attempt', 'flash', undefined, 'redpoint', 'repeat'] as const

const meta = {
  args: { grows: 2, type: 'flash' },
  component: TypeMark,
  render: ({ type }) => <Changing first={type} />,
} satisfies Meta<typeof TypeMark>
export default meta

type Story = StoryObj<typeof meta>

/** The button logs, edits and deletes: the icon fades, and the grade stays. */
export const Changes: Story = { args: { type: undefined } }
export const There: Story = {}

function Changing({ first }: { first: AscentType | undefined }) {
  const [at, setAt] = useState<number>()
  return (
    <View style={{ gap: 24, padding: 16 }}>
      <RouteMarks grade="8A" gradeFk={21} rating={2} type={at == null ? first : STATES[at % STATES.length]} />
      <Button onPress={() => setAt((last = 0) => last + 1)} title="Change" />
    </View>
  )
}
