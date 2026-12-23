import type { Meta, StoryObj } from '@storybook/react-native'
import { useState } from 'react'
import { Button, Text, View } from 'react-native'
import { useTheme } from '../../theme/useTheme'
import { Slide } from './Slide'
import { usePresence } from './usePresence'

const ONE = [{ id: 1 }]

function InAndOut() {
  const { surface, text } = useTheme()
  const [open, setOpen] = useState(true)
  const { drop, present } = usePresence(open ? ONE : [])
  return (
    <View style={{ gap: 16, padding: 24 }}>
      <Button onPress={() => setOpen(!open)} title="Toggle" />
      {present.map(({ item, leaving }) => (
        <Slide from={400} id={item.id} key={item.id} leaving={leaving} onGone={drop}>
          <Text style={{ backgroundColor: surface, color: text, padding: 16 }}>Slides</Text>
        </Slide>
      ))}
    </View>
  )
}

const meta = { component: InAndOut } satisfies Meta<typeof InAndOut>
export default meta

export const Default: StoryObj<typeof meta> = {}
