import type { Meta, StoryObj } from '@storybook/react-native'
import { useState } from 'react'
import { Button, View } from 'react-native'
import type { PillOffer } from './pill'
import { PillHost } from './PillHost'
import { usePillOffer } from './usePillOffer'

const SYNCING: PillOffer = { kind: 'syncing' }

function Offers() {
  const [syncing, setSyncing] = useState(false)
  const [count, setCount] = useState(0)
  usePillOffer(syncing ? SYNCING : undefined)
  usePillOffer(
    count === 0
      ? undefined
      : { icon: 'arrow-up-down', kind: 'action', label: `${count} new`, onPress: () => setCount(0) },
  )
  return (
    <View style={{ gap: 12, paddingTop: 160 }}>
      <Button onPress={() => setSyncing(!syncing)} title={syncing ? 'Stop syncing' : 'Sync'} />
      <Button onPress={() => setCount(count + 1)} title="One more" />
    </View>
  )
}

const meta = { args: { children: <Offers /> }, component: PillHost } satisfies Meta<typeof PillHost>
export default meta

export const Default: StoryObj<typeof meta> = {}
