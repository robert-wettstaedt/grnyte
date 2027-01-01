import { TextStep } from '../../../forms/fields/page/TextStep'
import { m } from '../../../paraglide/messages'
import { useRouteForm } from '../RouteContext'

/** The page of the form that the description is typed on. */
export function RouteDescription() {
  const { onChange, values } = useRouteForm()
  if (values == null) return null
  return (
    <TextStep
      label={m.routes_form_descriptionLabel()}
      name="description"
      onDone={(description) => onChange({ description })}
      value={values.description}
    />
  )
}
