import { m } from '../../../paraglide/messages'
import { PageField } from '../page/PageField'
import type { FirstAscensionist } from './rows'

interface Props {
  /** Opens the page that `FirstAscensionistsPage` stands on. */
  onOpen: () => void
  value: readonly FirstAscensionist[]
}

export const FirstAscensionistsField = ({ onOpen, value }: Props) => (
  <PageField
    label={m.routes_form_faClimbersLabel()}
    name="firstAscensionists"
    onOpen={onOpen}
    optional
    value={value.map(({ name }) => name).join(', ')}
  />
)
