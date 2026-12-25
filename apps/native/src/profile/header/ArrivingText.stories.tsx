import type { Meta, StoryObj } from '@storybook/react-native'
import { useEffect, useState } from 'react'
import { View } from 'react-native'
import { ThemedText } from '../../theme/ThemedText'
import { useTheme } from '../../theme/useTheme'
import { ArrivingText } from './ArrivingText'

/** Steps through `values`, one every second and a half. */
function Stepping({ values }: { values: (string | undefined)[] }) {
  const { text } = useTheme()
  const [step, setStep] = useState(0)
  useEffect(() => {
    const timer = setInterval(() => setStep((last) => (last + 1) % values.length), 1500)
    return () => clearInterval(timer)
  }, [values.length])
  return (
    <View style={{ alignItems: 'center', padding: 16 }}>
      <ArrivingText
        ramp="title1"
        style={{ color: text, fontSize: 28, fontWeight: '700', lineHeight: 34, textAlign: 'center' }}
        value={values[step]}
        width={140}
      />
      {/* Moves when the text above changes its height. */}
      <ThemedText>Below</ThemedText>
    </View>
  )
}

const meta = { component: Stepping } satisfies Meta<typeof Stepping>
export default meta
type Story = StoryObj<typeof meta>

export const Waiting: Story = { args: { values: [undefined] } }
export const Arrived: Story = { args: { values: ['Mara'] } }
export const Arriving: Story = { args: { values: [undefined, 'Mara'] } }
export const Changing: Story = { args: { values: ['128', '129'] } }
/** Look at it at the largest text size, too: it wraps. */
export const Long: Story = { args: { values: ['maximiliane.von.hohenfels.klettert'] } }
