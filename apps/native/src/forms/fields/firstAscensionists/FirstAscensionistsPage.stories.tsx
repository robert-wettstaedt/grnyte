import type { Meta, StoryObj } from '@storybook/react-native'
import { useState } from 'react'
import { Platform } from 'react-native'
import { m } from '../../../paraglide/messages'
import { FormBody } from '../../FormBody'
import { FirstAscensionistsPage } from './FirstAscensionistsPage'

const REGION = [
  { name: 'Lena Vogel' },
  { name: 'Jonas Brandt', userFk: 5, username: 'jonas' },
  { name: 'Amelie Koch' },
  { name: 'Ben Hartmann', userFk: 6, username: 'benh' },
]

const meta = {
  args: {
    answer: 'answered',
    me: { id: 7, username: 'robin' },
    onChange: () => undefined,
    region: REGION,
    search: '',
    value: [],
  },
  component: FirstAscensionistsPage,
  render: function Page({ search: typed, value: initial, ...args }) {
    const [search, setSearch] = useState(typed)
    const [value, setValue] = useState(initial)
    return (
      <FormBody busy={false} subtitle={m.routes_form_faHint()}>
        <FirstAscensionistsPage
          {...args}
          onChange={setValue}
          // iOS has it in the title bar, which a story has not.
          onSearch={Platform.OS === 'android' ? setSearch : undefined}
          search={search}
          value={value}
        />
      </FormBody>
    )
  },
} satisfies Meta<typeof FirstAscensionistsPage>

export default meta
type Story = StoryObj<typeof meta>

export const None: Story = {}
export const Several: Story = { args: { value: [{ name: 'Lena Vogel' }, { name: 'robin', userFk: 7 }] } }
export const Many: Story = {
  args: {
    region: Array.from({ length: 60 }, (_, i) => ({ name: `Person ${i + 1}` })),
    value: [{ name: 'Person 45' }],
  },
}
/** A tap on the last row adds the name, and another one takes it off again. */
export const NewName: Story = { args: { search: 'Le' } }
export const NewNameChosen: Story = { args: { value: [{ name: 'Paul Neumann' }, { name: 'Lena Vogel' }] } }
export const NoMatch: Story = { args: { search: 'x' } }
export const Loading: Story = { args: { answer: 'arriving', me: undefined, region: [] } }
export const StillLoading: Story = { args: { answer: 'arriving', search: 'Paul' } }
/** While the region's people arrive, the rows and footer become placeholders. */
export const ArrivingWithChosen: Story = { args: { answer: 'arriving', value: [{ name: 'Lena Vogel' }] } }
/** Offline before the first sync: a name can be added, but nobody knows whether it is new. */
export const NoAnswer: Story = { args: { answer: 'unanswered', region: [], search: 'Paul' } }
