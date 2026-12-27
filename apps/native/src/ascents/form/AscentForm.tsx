import { useLocalSearchParams, useRouter } from 'expo-router'
import { useRef } from 'react'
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
  const router = useRouter()
  // As the page was opened: with the route's other id the notes would open in a second, empty form.
  const { id } = useLocalSearchParams<{ id: string }>()
  const { grades, scale } = useGrading()
  const gradeOf = useGradeOf()
  const grade = route.gradeFk == null ? undefined : gradeOf(route.gradeFk)
  const { busy, cancel, onChange, refusal, submit, today, values } = useAscentForm()
  const notesOpened = useRef(-Infinity)
  return (
    <FormScreen
      action={{
        busy,
        incomplete: values.date == null || values.type == null,
        label: m.routes_log(),
        // The press acts 100 ms late, and the notes take a moment to cover the button. A save would close them with what is typed.
        // Not `isFocused`: iOS says so only once the way back has ended, and a press during it would be lost.
        onPress: () => {
          if (performance.now() - notesOpened.current > 700) submit()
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
        onOpenNotes={() => {
          notesOpened.current = performance.now()
          // `navigate`: two quick taps open one page.
          router.navigate(`/routes/${id}/ascents/add/notes`)
        }}
        scale={scale}
        today={today}
        values={values}
      />
    </FormScreen>
  )
}
