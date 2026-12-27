import type { Meta, StoryObj } from '@storybook/react-native'
import { useState } from 'react'
import { CheckContext, createClaim } from '../../forms/fields/check/CheckContext'
import { FormBody } from '../../forms/FormBody'
import { AreaFields } from './AreaFields'

const FILLED = {
  description: 'Park at the barrier, not in front of it.\nClosed from February to June for the eagle owl.',
  name: 'North face',
}

const meta = {
  args: { onChange: () => undefined, onOpenDescription: () => undefined, values: FILLED },
  component: AreaFields,
  render: function Fields({ values: initial, ...args }) {
    const [values, setValues] = useState(initial)
    return (
      <FormBody busy={false}>
        <AreaFields
          {...args}
          onChange={(change) => setValues((current) => ({ ...current, ...change }))}
          values={values}
        />
      </FormBody>
    )
  },
} satisfies Meta<typeof AreaFields>

export default meta
type Story = StoryObj<typeof meta>

export const Filled: Story = {}
export const WithoutDescription: Story = { args: { values: { description: '', name: 'North face' } } }
export const NameTaken: Story = {
  decorators: [
    (Story) => {
      const [check] = useState(() => ({
        asked: 0,
        claim: createClaim(),
        refusal: { code: 'areas_nameExists', field: 'name', params: { name: 'North face' } },
      }))
      return (
        <CheckContext value={check}>
          <Story />
        </CheckContext>
      )
    },
  ],
}
