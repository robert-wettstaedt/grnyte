import type { Meta, StoryObj } from '@storybook/react-native'
import { useState } from 'react'
import { Button } from 'react-native'
import { nothing } from '../auth/story.harness'
import { withMedia } from '../media/stories.fixture'
import { RouteLine } from '../route/RouteLine'
import { FieldGroup } from './fields/group/FieldGroup'
import { TextField } from './fields/text/TextField'
import { FormBody } from './FormBody'
import { RefusingForm } from './story.harness'

const ROUTE = (
  <RouteLine grade="8A" gradeFk={21} name="The long way up and all the way back down, sit start" rating={2} />
)

const meta = {
  args: {
    busy: false,
    children: (
      <FieldGroup>
        {['Name', 'Path', 'Note'].map((label) => (
          <TextField key={label} label={label} name={label} onChangeText={nothing} placeholder="Your text" value="" />
        ))}
      </FieldGroup>
    ),
    title: 'Sample form',
  },
  component: FormBody,
} satisfies Meta<typeof FormBody>

export default meta
type Story = StoryObj<typeof meta>

export const Fields: Story = {}
export const Saving: Story = { args: { busy: true } }
export const LineOnly: Story = { args: { subtitle: 'Enter the code from the email.', title: undefined } }
/** Content in a card: a long text wraps in it. */
export const Card: Story = {
  args: { about: ROUTE, title: undefined },
}
/** Press the button: the line fades in, and the card and the fields slide down. */
export const CardAndLine: Story = {
  args: { about: ROUTE, title: undefined },
  render: function LineArrives(args) {
    const [line, setLine] = useState<string>()
    return (
      <FormBody
        {...args}
        pinned={
          <Button onPress={() => setLine(line == null ? 'Someone else changed a field.' : undefined)} title="Line" />
        }
        subtitle={line}
      />
    )
  },
}
export const LongTitle: Story = { args: { title: 'Zustiegsbeschreibung bearbeiten' } }
/** Scroll away, then refuse a field by its button: it comes into view with its error. */
export const Refused: Story = { decorators: [withMedia], render: () => <RefusingForm /> }
