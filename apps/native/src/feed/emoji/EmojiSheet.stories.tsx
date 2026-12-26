import type { Meta, StoryObj } from '@storybook/react-native'
import { useState } from 'react'
import { Button, View } from 'react-native'
import { EmojiSheet } from './EmojiSheet'

const nothing = () => undefined

const meta = {
  args: { onChoose: nothing, onClose: nothing, open: false, own: undefined },
  component: EmojiSheet,
  render: function Opens({ own: first }) {
    const [open, setOpen] = useState(false)
    const [own, setOwn] = useState(first)
    return (
      <View style={{ padding: 24 }}>
        <Button onPress={() => setOpen(true)} title={own ?? 'Open'} />
        <EmojiSheet
          onChoose={(emoji) => {
            setOwn(emoji)
            setOpen(false)
          }}
          onClose={() => setOpen(false)}
          open={open}
          own={own}
        />
      </View>
    )
  },
} satisfies Meta<typeof EmojiSheet>
export default meta
type Story = StoryObj<typeof meta>

export const Opens: Story = {}
export const Holding: Story = { args: { own: '😍' } }
