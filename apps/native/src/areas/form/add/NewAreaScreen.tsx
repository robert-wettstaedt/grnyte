import { useOpenStep } from '../../../forms/fields/page/useOpenStep'
import { FormScreen } from '../../../forms/FormScreen'
import { EditNotice } from '../../../forms/row/EditNotice'
import { FormNotice } from '../../../forms/row/FormNotice'
import { m } from '../../../paraglide/messages'
import { BelongsTo } from '../../../route/section/BelongsTo'
import { useNewArea } from './NewAreaContext'
import { NewAreaFields } from './NewAreaFields'

/** The first page of the form: the name, the way to the description, the region where it is asked, and the action. Or why there is no form. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; each state is seen on devices
export function NewAreaScreen() {
  const { busy, cancel, descriptionPage, onChange, place, refusal, regions, state, submit, subtitle, values } =
    useNewArea()
  const { open, opening } = useOpenStep()
  const bar = { onCancel: cancel, title: m.areas_newArea() }
  if (state === 'sector')
    return (
      <FormNotice {...bar} description={m.areas_notAnAreaBody()} heading={m.areas_notAnAreaTitle()} icon="layers" />
    )
  if (state === 'noRegion')
    return (
      <FormNotice {...bar} description={m.areas_noAddableRegion()} heading={m.form_noPermissionTitle()} icon="lock" />
    )
  // While the place is read the fields wait, as every form's: no text about loading.
  const waiting = state === 'waiting'
  if (state !== 'ready' && !waiting) return <EditNotice {...bar} missing={m.areas_notFound()} state={state} />
  return (
    <FormScreen
      {...bar}
      above={place && !waiting ? <BelongsTo {...place} title={m.form_addTo()} /> : undefined}
      action={{
        busy,
        incomplete: waiting || values.name.trim() === '',
        label: m.common_add(),
        onPress: () => {
          if (!opening()) void submit()
        },
        saves: true,
      }}
      refusal={refusal}
      subtitle={waiting ? undefined : subtitle}
    >
      <NewAreaFields
        // The name takes the focus once it can be typed in.
        key={waiting ? 'waiting' : 'ready'}
        onChange={onChange}
        onOpenDescription={() => open(descriptionPage)}
        regions={waiting ? undefined : regions}
        values={waiting ? undefined : values}
      />
    </FormScreen>
  )
}
