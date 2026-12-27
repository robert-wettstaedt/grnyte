import { useLocalSearchParams } from 'expo-router'
import { useOpenStep } from '../../forms/fields/page/useOpenStep'
import { FormScreen } from '../../forms/FormScreen'
import { m } from '../../paraglide/messages'
import { RouteLine } from '../../route/RouteLine'
import { useGradeOf } from '../../settings/useGradeOf'
import { useGrading } from '../../settings/useGrading'
import { useAscentForm } from './AscentContext'
import { AscentFields } from './AscentFields'
import type { AscentRoute } from './device/ascentRoute'

/** The first page of the form: everything but the notes' text, and the action. */
export function AscentForm({ route }: { route: AscentRoute }) {
  // As the page was opened: with the route's other id the notes would open in a second, empty form.
  const { id } = useLocalSearchParams<{ id: string }>()
  const { grades, scale } = useGrading()
  const gradeOf = useGradeOf()
  const grade = route.gradeFk == null ? undefined : gradeOf(route.gradeFk)
  const { busy, cancel, onChange, refusal, submit, today, values } = useAscentForm()
  const { open, opening } = useOpenStep()
  return (
    <FormScreen
      action={{
        busy,
        incomplete: values.date == null || values.type == null,
        label: m.routes_log(),
        onPress: () => {
          if (!opening()) submit()
        },
        saves: true,
      }}
      onCancel={cancel}
      refusal={refusal}
      subtitle={<RouteLine grade={grade} gradeFk={route.gradeFk} name={route.name} rating={route.rating} />}
      title={m.ascents_form_newTitle()}
    >
      <AscentFields
        grades={grades}
        onChange={onChange}
        onOpenNotes={() => open(`/routes/${id}/ascents/add/notes`)}
        scale={scale}
        today={today}
        values={values}
      />
    </FormScreen>
  )
}
