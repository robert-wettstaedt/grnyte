import type { Meta, StoryObj } from '@storybook/react-native'
import { nothing } from '../auth/story.harness'
import { FieldGroup } from './fields/group/FieldGroup'
import { TextField } from './fields/text/TextField'
import { FormBody } from './FormBody'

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
export const LineOnly: Story = { args: { subtitle: 'Karma · 7A', title: undefined } }
export const LongTitle: Story = { args: { title: 'Zustiegsbeschreibung bearbeiten' } }
