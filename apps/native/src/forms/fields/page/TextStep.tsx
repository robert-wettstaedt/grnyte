import { useRef, useState } from 'react'
import { m } from '../../../paraglide/messages'
import { useTitleBelow } from '../../actions/bar'
import { useEntering } from '../../edit/state/entering'
import type { Clearing } from './page'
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
  useEntering(name, true)
  const below = useTitleBelow(label, true)
  const page = useRef<Clearing>(null)
  const clear = () => {
    page.current?.clear()
    setText('')
  }
  return (
    <>
      <StepBar
        changed={text !== value}
        onClear={text === '' ? null : clear}
        onDone={() => onDone(text)}
        title={label}
      />
      <TextPage
        clearing={page}
        label={label}
        name={name}
        onChangeText={setText}
        placeholder={m.editor_placeholder()}
        title={below}
        value={text}
      />
    </>
  )
}
