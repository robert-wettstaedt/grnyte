import type { Meta, StoryObj } from '@storybook/react-native'
import { useState } from 'react'
import { Button } from 'react-native'
import { nothing } from '../../../auth/story.harness'
import { aFile, FILES, withMedia } from '../../../media/stories.fixture'
import { Thumbs } from './Thumbs'

const meta = {
  args: { files: FILES, large: false, margin: 0, onOpen: nothing },
  component: Thumbs,
  decorators: [withMedia],
} satisfies Meta<typeof Thumbs>
export default meta
type Story = StoryObj<typeof meta>

export const Small: Story = {}
export const Large: Story = { args: { large: true } }
/** Narrower than a finger needs: 48 wide while small, its picture cut. */
export const Narrow: Story = { args: { files: [aFile({ aspect: 9 / 16, id: 'narrow' }), ...FILES] } }
export const One: Story = { args: { files: [aFile()] } }
/** The button opens and closes it, as the row around it does. */
export const Growing: Story = {
  render: function Growing(args) {
    const [large, setLarge] = useState(false)
    return (
      <>
        <Button onPress={() => setLarge(!large)} title="Toggle" />
        <Thumbs {...args} large={large} />
      </>
    )
  },
}
