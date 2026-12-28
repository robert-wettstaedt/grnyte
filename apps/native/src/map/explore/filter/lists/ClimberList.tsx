import { FieldGroup, ListItem, Text } from '@expo/ui'
import type { FirstAscensionistGroup } from '@grnyte/shared/entities/guidebook/firstAscensionist/group'
import type { ParsedRouteFilter } from '@grnyte/shared/map/explore/filter'
import { selectable } from '../../../../forms/fields/tags/selectable'
import { m } from '../../../../paraglide/messages'
import { SearchNotice } from '../../../../ui/notice/SearchNotice'
import { SheetForm } from '../../../sheet/SheetForm'
import type { ChangeDraft } from '../draft'
import { isChosen, toggleClimber } from '../edit'

interface Props {
  climbers: FirstAscensionistGroup[]
  draft: ParsedRouteFilter
  /** The reader's id. */
  me?: number
  onChange: ChangeDraft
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
    <ListItem
      key={name}
      {...selectable(isChosen(draft, climber), () => onChange((latest) => toggleClimber(latest, climber)))}
    >
      {name}
    </ListItem>
  )
  return (
    // With nobody at all they are still being read: the filter leads here only when there are some.
    <SheetForm empty={climbers.length > 0 && found.length === 0 && <SearchNotice announce query={search.trim()} />}>
      {mine != null && term === '' && <FieldGroup.Section>{row(mine, m.filter_firstAscentByMe())}</FieldGroup.Section>}
      <FieldGroup.Section>
        {listed.map((climber) => row(climber))}
        {found.length > listed.length && (
          <FieldGroup.SectionFooter>
            <Text>{m.filter_firstAscensionistsMore({ count: found.length - listed.length })}</Text>
          </FieldGroup.SectionFooter>
        )}
      </FieldGroup.Section>
    </SheetForm>
  )
}
