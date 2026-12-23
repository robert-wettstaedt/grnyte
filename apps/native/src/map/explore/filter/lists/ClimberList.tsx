import { FieldGroup, ListItem, Text } from '@expo/ui'
import type { FirstAscensionistGroup } from '@grnyte/shared/entities/guidebook/firstAscensionist/group'
import type { ParsedRouteFilter } from '@grnyte/shared/map/explore/filter'
import en from '@grnyte/shared/messages/en'
import { fill } from '../../../../auth/message'
import { SheetForm } from '../../../sheet/SheetForm'
import { isChosen, toggleClimber } from '../edit'
import { selectable } from '../rows/selectable'

interface Props {
  climbers: FirstAscensionistGroup[]
  draft: ParsedRouteFilter
  /** The reader's id. */
  me?: number
  onChange: (draft: ParsedRouteFilter) => void
  search: string
}

const LIMIT = 30
/** In a list this short, the reader is found without a row of their own on top. */
const SHORT = 5

/** Climbers by name, the reader first once the list is long. */
export function ClimberList({ climbers, draft, me, onChange, search }: Props) {
  const mine = me == null || climbers.length <= SHORT ? undefined : climbers.find(({ userFk }) => userFk === me)
  const term = search.trim().toLowerCase()
  const found = climbers.filter(({ name }) => name.toLowerCase().includes(term))
  // Every chosen one, however far down: it could not be taken back otherwise.
  const listed = found.filter((climber, at) => at < LIMIT || isChosen(draft, climber))
  const row = (climber: FirstAscensionistGroup, name = climber.name) => (
    <ListItem key={name} {...selectable(isChosen(draft, climber), () => onChange(toggleClimber(draft, climber)))}>
      {name}
    </ListItem>
  )
  return (
    <SheetForm>
      {mine != null && term === '' && <FieldGroup.Section>{row(mine, en.filter_firstAscentByMe)}</FieldGroup.Section>}
      <FieldGroup.Section>
        {listed.map((climber) => row(climber))}
        {/* Without a search an empty list has not been read yet. */}
        {term !== '' && found.length === 0 && <Text>{en.filter_noResults}</Text>}
        {found.length > listed.length && (
          <FieldGroup.SectionFooter>
            <Text>{fill(en.filter_firstAscensionistsMore, { count: found.length - listed.length })}</Text>
          </FieldGroup.SectionFooter>
        )}
      </FieldGroup.Section>
    </SheetForm>
  )
}
