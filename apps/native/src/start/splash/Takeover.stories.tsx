import type { Meta, StoryObj } from '@storybook/react-native'
import { useState } from 'react'
import { Button, View } from 'react-native'
import { ThemedText } from '../../theme/ThemedText'
import { useTheme } from '../../theme/useTheme'
import { Takeover } from './Takeover'

/** A page that a start leads to. The button plays the takeover again. */
function Start() {
  const [starts, setStarts] = useState(1)
  const [over, setOver] = useState(0)
  return (
    <View style={{ backgroundColor: useTheme().surface, flex: 1, justifyContent: 'space-around', padding: 24 }}>
      <ThemedText>The app</ThemedText>
      <Button onPress={() => setStarts(starts + 1)} title="Start again" />
      {over < starts && <Takeover key={starts} onOver={() => setOver(starts)} wait={0} />}
    </View>
  )
}

const meta = { component: Start } satisfies Meta<typeof Start>
export default meta

export const OverAPage: StoryObj<typeof meta> = {}
