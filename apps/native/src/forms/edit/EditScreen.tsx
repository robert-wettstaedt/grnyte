import { useLocalSearchParams, type Href } from 'expo-router'
import type { ReactNode } from 'react'
import { m } from '../../paraglide/messages'
import { useOpenStep } from '../fields/page/useOpenStep'
import { FormScreen } from '../FormScreen'
import { EditNotice } from '../row/EditNotice'
import { useEdit } from './EditContext'
import { EditFields, type NameField } from './EditFields'

interface Props {
  /** Asks before the save where that is needed, and answers whether to go on. */
  confirmSave?: () => Promise<boolean>
  /** Draws the location below name and description. `moves`: its rows slide. `open` opens a page of the form. */
  location?: (section: { moves: boolean; open: (page: Href) => void }) => ReactNode
  missing: string
  name: NameField
  /** Where the form's pages are: `/<path>/<id>/edit`. */
  path: 'areas' | 'blocks'
  title: string
}

/** The first page of the form: the name, the way to the description, and the action. Or why there is no form. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; each state is seen on devices
export function EditScreen({ confirmSave, location, missing, name, path, title }: Props) {
  // As the page was opened: with the row's other id the description would open in a second form.
  const { id } = useLocalSearchParams<{ id: string }>()
  const { busy, cancel, conflicts, onChange, refusal, state, submit, subtitle, values, versions } = useEdit()
  const { open, opening } = useOpenStep()
  const bar = { onCancel: cancel, title }
  const quiet = () => {}
  const waiting = state === 'waiting'
  const fields = (
    <EditFields
      conflicts={conflicts}
      location={waiting ? undefined : location && ((moves) => location({ moves, open }))}
      name={name}
      onChange={waiting ? quiet : onChange}
      onOpenDescription={waiting ? quiet : () => open(`/${path}/${id}/edit/description`)}
      values={values}
      versions={versions}
    />
  )
  if (state === 'missing' || state === 'denied') return <EditNotice {...bar} missing={missing} state={state} />
  return (
    <FormScreen
      {...bar}
      action={{
        busy,
        incomplete: !name.optional && values.name.trim() === '',
        label: m.common_save(),
        onPress: () => {
          if (opening()) return
          if (confirmSave == null) void submit()
          else void confirmSave().then((goOn) => (goOn ? submit() : undefined))
        },
        saves: true,
      }}
      moves={values.pin == null ? 0 : 1}
      refusal={refusal}
      subtitle={subtitle}
      waiting={waiting}
    >
      {fields}
    </FormScreen>
  )
}
