import { EditScreen } from '../../forms/edit/EditScreen'
import { m } from '../../paraglide/messages'

export function BlockScreen() {
  return (
    <EditScreen
      missing={m.blocks_notFound()}
      name={{ hint: m.blocks_add_nameHint(), label: m.blocks_add_nameLabel(), optional: true }}
      path="blocks"
      title={m.blocks_editBlock()}
    />
  )
}
