import { useReader } from '../../account/useReader'
import { useOpenStep } from '../../forms/fields/page/useOpenStep'
import { FormScreen } from '../../forms/FormScreen'
import { EditNotice } from '../../forms/row/EditNotice'
import { m } from '../../paraglide/messages'
import { RouteLine } from '../../route/RouteLine'
import { useGradeOf } from '../../settings/useGradeOf'
import { useGrading } from '../../settings/useGrading'
import { useAscentForm } from './AscentContext'
import { AscentFields } from './AscentFields'

/** The first page of the form: everything but the notes' text, and the action. Or why there is no form. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; each state is seen on devices
export function AscentScreen() {
  const { grades, scale } = useGrading()
  const { imperial } = useReader()
  const gradeOf = useGradeOf()
  const { action, cancel, missing, notesPage, route, state, title, ...form } = useAscentForm()
  const { open, opening } = useOpenStep()
  const bar = { onCancel: cancel, title }
  const quiet = () => {}
  const waiting = state === 'waiting'
  const fields = (
    <AscentFields
      conflicts={form.conflicts}
      grades={grades}
      imperial={imperial}
      onChange={waiting ? quiet : form.onChange}
      onOpenNotes={waiting ? quiet : () => open(notesPage)}
      routeGrade={route?.gradeFk}
      scale={scale}
      today={form.today}
      values={form.values}
      versions={form.versions}
    />
  )
  if (state === 'missing' || state === 'denied')
    return <EditNotice {...bar} denied={m.ascents_notYours()} missing={missing} state={state} />
  return (
    <FormScreen
      {...bar}
      about={
        route == null ? undefined : (
          <RouteLine grade={gradeOf(route.gradeFk)} gradeFk={route.gradeFk} name={route.name} rating={route.rating} />
        )
      }
      action={{
        busy: form.busy,
        incomplete: form.values.type == null,
        label: action,
        onPress: () => {
          if (!opening()) void form.submit()
        },
        saves: true,
      }}
      refusal={form.refusal}
      subtitle={form.subtitle}
      waiting={waiting}
    >
      {fields}
    </FormScreen>
  )
}
