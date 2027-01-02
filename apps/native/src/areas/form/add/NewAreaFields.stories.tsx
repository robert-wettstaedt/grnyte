import type { Meta, StoryObj } from '@storybook/react-native'
import { useState } from 'react'
import { CheckContext, createClaim } from '../../../forms/fields/check/CheckContext'
import { FormBody } from '../../../forms/FormBody'
import { m } from '../../../paraglide/messages'
import { BelongsTo } from '../../../route/section/BelongsTo'
import { EMPTY } from './device/newArea'
import { NewAreaFields } from './NewAreaFields'

const REGIONS = [
  { name: 'Frankenjura', nid: 1 },
  { name: 'Pfalz', nid: 2 },
]

const meta = {
  args: { onChange: () => undefined, onOpenDescription: () => undefined, values: EMPTY },
  component: NewAreaFields,
  render: function Fields({ values: initial, ...args }) {
    const [values, setValues] = useState(initial)
    return (
      <FormBody
        above={args.regions ? undefined : <BelongsTo kind="area" name="Forest" region="Harz" title={m.form_addTo()} />}
        busy={false}
      >
        <NewAreaFields
          {...args}
          onChange={(change) => setValues((current) => current && { ...current, ...change })}
          values={values}
        />
      </FormBody>
    )
  },
} satisfies Meta<typeof NewAreaFields>

export default meta
type Story = StoryObj<typeof meta>

export const UnderAnArea: Story = {}
export const OneRegion: Story = {
  render: (args) => (
    <FormBody above={<BelongsTo kind="region" name="Harz" title={m.form_addTo()} />} busy={false}>
      <NewAreaFields {...args} />
    </FormBody>
  ),
}
export const AtTheTop: Story = { args: { regions: REGIONS } }
export const RegionChosen: Story = { args: { regions: REGIONS, values: { ...EMPTY, name: 'North', regionFk: 2 } } }
export const Waiting: Story = { args: { values: undefined } }
export const RefusedName: Story = {
  args: { values: { description: 'By the stream', name: 'North', regionFk: undefined } },
  decorators: [
    (Story) => (
      <CheckContext
        value={{
          asked: 0,
          claim: createClaim(),
          refusal: { code: 'refused', field: 'name', known: true, message: 'An area of this name exists here.' },
        }}
      >
        <Story />
      </CheckContext>
    ),
  ],
}
