import { EditScreen } from '../../forms/edit/EditScreen'
import { m } from '../../paraglide/messages'
import { checkName } from './device/saveArea'

export function AreaScreen() {
  return (
    <EditScreen
      missing={m.areas_notFound()}
      name={{ check: checkName, hint: m.areas_nameHint(), label: m.areas_namePlaceholder() }}
      path="areas"
      title={m.areas_editArea()}
    />
  )
}
