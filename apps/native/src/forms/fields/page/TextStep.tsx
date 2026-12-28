import { useState } from 'react'
import { m } from '../../../paraglide/messages'
import { StepBar } from './StepBar'
import { TextPage } from './TextPage'

/** The page of a form that one long text is typed on. The form gets it on Done; any other way back drops it. */
export function TextStep({
  label,
  name,
  onDone,
  value,
}: {
  label: string
  name: string
  onDone: (text: string) => void
  value: string
}) {
  const [text, setText] = useState(value)
  return (
    <>
      <StepBar changed={text !== value} onDone={() => onDone(text)} title={label} />
      <TextPage label={label} name={name} onChangeText={setText} placeholder={m.editor_placeholder()} value={text} />
    </>
  )
}
