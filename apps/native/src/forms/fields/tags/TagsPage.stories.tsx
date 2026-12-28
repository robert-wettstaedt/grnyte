import { DEFAULT_TAGS } from '@grnyte/shared/entities/membership/region/tags'
import type { Meta, StoryObj } from '@storybook/react-native'
import { useState } from 'react'
import { m } from '../../../paraglide/messages'
import { FormBody } from '../../FormBody'
import { TagsPage } from './TagsPage'

const meta = {
  args: { onChange: () => undefined, tags: DEFAULT_TAGS, value: [] },
  component: TagsPage,
  render: function Page({ value: initial, ...args }) {
    const [value, setValue] = useState(initial)
    return (
      <FormBody busy={false} subtitle={m.routes_form_tagsHint()}>
        <TagsPage {...args} onChange={setValue} value={value} />
      </FormBody>
    )
  },
} satisfies Meta<typeof TagsPage>

export default meta
type Story = StoryObj<typeof meta>

export const None: Story = {}
export const Some: Story = { args: { value: ['SD', 'high'] } }
/** As many as a region can have, the first as long as a tag can be. */
export const Many: Story = {
  args: {
    tags: ['a very long tag of 30 letters!', ...Array.from({ length: 29 }, (_, i) => `tag ${i + 10}`)],
    value: ['a very long tag of 30 letters!', 'tag 12', 'tag 30'],
  },
}
/** The region no longer has "morning shade": it can be taken off, and put back while the page is open. */
export const Removed: Story = { args: { value: ['SD', 'morning shade'] } }
