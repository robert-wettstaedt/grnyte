import type { Meta, StoryObj } from '@storybook/react-native'
import { useState } from 'react'
import { FONT_LADDER } from '../../forms/fields/grade/fixture'
import { FormBody } from '../../forms/FormBody'
import { RouteLine } from '../../route/RouteLine'
import { AscentFields } from './AscentFields'

const meta = {
  args: {
    grades: FONT_LADDER,
    onChange: () => undefined,
    onOpenNotes: () => undefined,
    scale: 'FB',
    today: '2026-05-01',
    values: { date: '2026-05-01', notes: '' },
  },
  component: AscentFields,
  render: function Fields({ values: initial, ...args }) {
    const [values, setValues] = useState(initial)
    return (
      <FormBody busy={false} subtitle={<RouteLine grade="8A" gradeFk={21} name="Karma" rating={2} />}>
        <AscentFields
          {...args}
          onChange={(change) => setValues((current) => ({ ...current, ...change }))}
          values={values}
        />
      </FormBody>
    )
  },
} satisfies Meta<typeof AscentFields>

export default meta
type Story = StoryObj<typeof meta>

export const Empty: Story = {}
export const Filled: Story = {
  args: {
    values: {
      date: '2026-04-12',
      gradeFk: 12,
      notes: 'Left heel high, then go for the sloper.\nCold and dry, the last move finally stuck.',
      rating: 3,
      type: 'redpoint',
    },
  },
}
