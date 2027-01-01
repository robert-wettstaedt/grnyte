import { m } from '../../../paraglide/messages'
import { heldOf, type Held } from '../check/fieldProps'
import { PageField } from '../page/PageField'
import type { FirstAscensionist } from './rows'

type Props = Held<readonly FirstAscensionist[]> & {
  /** Opens the page that `FirstAscensionistsPage` stands on. */
  onOpen: () => void
  /** As `PageField`'s. */
  version?: string
}

export const FirstAscensionistsField = ({ onOpen, value, version }: Props) => (
  <PageField
    label={m.routes_form_faClimbersLabel()}
    name="firstAscensionists"
    onOpen={onOpen}
    optional
    version={version}
    {...heldOf(value, (people) => people.map(({ name }) => name).join(', '))}
  />
)
