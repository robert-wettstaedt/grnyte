import type { Meta, StoryObj } from '@storybook/react-native'
import { useState } from 'react'
import { Button, View } from 'react-native'
import { SolidGround } from './SolidGround'

/** Only where Apple's glass is: elsewhere the sheet has its own ground. */
const meta = {
  args: { shown: true },
  component: SolidGround,
  render: function Changing(args) {
    const [shown, setShown] = useState(args.shown)
    return (
      <View style={{ flex: 1, justifyContent: 'center' }}>
        <SolidGround shown={shown} />
        <Button onPress={() => setShown(!shown)} testID="change" title={shown ? 'Glass' : 'Solid'} />
      </View>
    )
  },
} satisfies Meta<typeof SolidGround>
export default meta

type Story = StoryObj<typeof meta>

export const Changing: Story = {}
