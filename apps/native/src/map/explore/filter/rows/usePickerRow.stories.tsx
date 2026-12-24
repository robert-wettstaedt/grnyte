import { FieldGroup, Host } from '@expo/ui'
import type { Meta, StoryObj } from '@storybook/react-native'
import { useState } from 'react'
import { usePickerRow } from './usePickerRow'

function Form({ detail, label }: { detail?: string; label: string }) {
  const pickerRow = usePickerRow()
  const [value, setValue] = useState('any')
  return (
    <Host style={{ flex: 1 }}>
      <FieldGroup>
        <FieldGroup.Section>
          {pickerRow({
            detail,
            label,
            onChange: setValue,
            options: ['any', 'one', 'two'].map((option) => ({ label: option, value: option })),
            value,
          })}
        </FieldGroup.Section>
      </FieldGroup>
    </Host>
  )
}

const meta = { component: Form } satisfies Meta<typeof Form>
export default meta
type Story = StoryObj<typeof meta>

export const Short: Story = { args: { label: 'Rating' } }
export const Detail: Story = { args: { detail: 'A line that says more', label: 'Rating' } }
export const Long: Story = { args: { label: 'A name that is longer than its row is wide' } }
