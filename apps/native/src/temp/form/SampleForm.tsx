import { useState } from 'react'
import { useSubmit } from '../../auth/ui/useSubmit'
import { FieldGroup } from '../../forms/fields/FieldGroup'
import { TextField } from '../../forms/fields/text/TextField'
import { FormScreen } from '../../forms/FormScreen'
import { useLeaveGuard } from '../../forms/useLeaveGuard'

// Temporary, with `SampleSteps`: the first real form replaces them. Its labels are English literals.

/** One page: saving closes it onto a new page, as an add form does. The note "refuse", "short" or "delete" shows that state. */
export function SampleForm() {
  const [note, setNote] = useState('')
  const [path, setPath] = useState('')
  const [rest, setRest] = useState<Record<string, string>>({})
  const other = (name: string) => ({
    name,
    onChangeText: (text: string) => setRest((texts) => ({ ...texts, [name]: text })),
    optional: true,
    value: rest[name] ?? '',
  })
  const { cancel, finish } = useLeaveGuard([note, path, ...Object.values(rest)].some((text) => text !== ''))
  const { busy, refusal, submit } = useSubmit(async () => {
    await new Promise((resolve) => setTimeout(resolve, 1500))
    if (note.toLowerCase() === 'refuse') return { code: 'form_noPermission' }
    if (note.toLowerCase() === 'short') return { code: 'auth_passwordTooShort', field: 'note' }
    finish('/feed/7')
  })
  const destructive = note.toLowerCase() === 'delete'
  return (
    <FormScreen
      action={{
        busy,
        destructive,
        incomplete: note.trim() === '' || path.trim() === '',
        label: destructive ? 'Delete' : 'Save',
        onPress: submit,
        saves: !destructive,
      }}
      onCancel={cancel}
      refusal={refusal}
      title="Sample form"
    >
      <FieldGroup>
        <TextField label="Note" name="note" onChangeText={setNote} placeholder="Your note" value={note} />
        <TextField label="Path" name="path" onChangeText={setPath} placeholder="How to get there" value={path} />
        <TextField hint="Everybody in the region sees it." label="Contact" {...other('contact')} />
      </FieldGroup>
      {[1, 4].map((first) => (
        <FieldGroup key={first}>
          {[first, first + 1, first + 2].map((row) => (
            <TextField key={row} label={`Row ${row}`} {...other(`row${row}`)} />
          ))}
        </FieldGroup>
      ))}
      <FieldGroup>
        <TextField label="Last" {...other('last')} />
      </FieldGroup>
    </FormScreen>
  )
}
