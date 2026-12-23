import { FieldGroup, Host } from '@expo/ui'
import type { Meta, StoryObj } from '@storybook/react-native'
import { useState } from 'react'
import { toggleRow } from './toggleRow'

function Form({ label, start }: { label: string; start: boolean }) {
  const [value, setValue] = useState(start)
  return (
    <Host style={{ flex: 1 }}>
      <FieldGroup>
        <FieldGroup.Section>{toggleRow({ label, onChange: setValue, value })}</FieldGroup.Section>
      </FieldGroup>
    </Host>
  )
}

const meta = { component: Form } satisfies Meta<typeof Form>
export default meta
type Story = StoryObj<typeof meta>

export const Off: Story = { args: { label: 'Favorites only', start: false } }
export const On: Story = { args: { label: 'Favorites only', start: true } }
export const Long: Story = {
  args: { label: 'A name that is longer than its row is wide, over two lines', start: true },
}
