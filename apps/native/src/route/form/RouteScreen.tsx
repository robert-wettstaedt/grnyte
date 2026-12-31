import { useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { useOpenStep } from '../../forms/fields/page/useOpenStep'
import { FormScreen } from '../../forms/FormScreen'
import { EditNotice } from '../../forms/row/EditNotice'
import { m } from '../../paraglide/messages'
import { useGrading } from '../../settings/useGrading'
import { RatingGuideSheet } from './RatingGuideSheet'
import { useRouteForm } from './RouteContext'
import { RouteFields } from './RouteFields'

/** The first page of the form: every field, and the action. Or why there is no form. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; each state is seen on devices
export function RouteScreen() {
  // As the page was opened: with the route's other id a later page would open in a second form.
  const { id } = useLocalSearchParams<{ id: string }>()
  const { grades, scale } = useGrading()
  const { busy, cancel, conflicts, onChange, refusal, row, seed, state, submit, subtitle, values, versions } =
    useRouteForm()
  const { open, opening } = useOpenStep()
  const [guide, setGuide] = useState(false)
  const bar = { onCancel: cancel, title: m.routes_editRoute() }
  const quiet = () => {}
  const waiting = state === 'waiting'
  const fields = (
    <RouteFields
      conflicts={conflicts}
      grades={grades}
      // By the tags it opened with: the last one taken off can be put back.
      hasTags={row != null && row.regionTags.length + seed.tags.length > 0}
      onChange={waiting ? quiet : onChange}
      onGuide={waiting ? quiet : () => setGuide(true)}
      onOpen={waiting ? quiet : (step) => open(`/routes/${id}/edit/${step}`)}
      scale={scale}
      values={values}
      versions={versions}
    />
  )
  if (state === 'missing' || state === 'denied')
    return <EditNotice {...bar} missing={m.routes_notFound()} state={state} />
  return (
    <>
      <FormScreen
        {...bar}
        action={{
          busy,
          label: m.common_save(),
          onPress: () => {
            if (!opening()) void submit()
          },
          saves: true,
        }}
        refusal={refusal}
        subtitle={subtitle}
        waiting={waiting}
      >
        {fields}
      </FormScreen>
      <RatingGuideSheet onClose={() => setGuide(false)} open={guide} />
    </>
  )
}
