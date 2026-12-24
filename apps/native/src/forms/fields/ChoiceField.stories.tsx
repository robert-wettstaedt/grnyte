import type { Meta, StoryObj } from '@storybook/react-native'
import { nothing } from '../../auth/story.harness'
import { FormBody } from '../FormBody'
import { ChoiceField } from './ChoiceField'
import { FieldGroup } from './FieldGroup'

const meta = {
  args: {
    hint: 'You can change it later.',
    label: 'Grade scale',
    name: 'scale',
    onChange: nothing,
    options: [
      { label: 'Fontainebleau', value: 'FB' },
      { label: 'V scale', value: 'V' },
    ],
    value: 'FB',
  },
  component: ChoiceField,
  decorators: [
    (Story) => (
      <FormBody busy={false} title="Sample form">
        <FieldGroup>
          <Story />
        </FieldGroup>
      </FormBody>
    ),
  ],
} satisfies Meta<typeof ChoiceField>

export default meta
type Story = StoryObj<typeof meta>

export const First: Story = {}
export const Second: Story = { args: { value: 'V' } }
