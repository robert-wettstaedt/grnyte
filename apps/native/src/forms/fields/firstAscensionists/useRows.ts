import { useState } from 'react'
import { m } from '../../../paraglide/messages'
import { getLocale } from '../../../paraglide/runtime'
import { rowsOf, toggled, type FirstAscensionist, type Source } from './rows'

export interface FirstAscensionistsPageProps extends Source {
  /** Takes a state's setter: a second tap can come before the first is rendered, and must build on it. */
  onChange: (change: (value: readonly FirstAscensionist[]) => FirstAscensionist[]) => void
  /** Brings the search field. On iOS that needs a stack, so stories leave it out. */
  onSearch?: (search: string) => void
  /** Empty whenever the page opens: iOS's field always starts empty. */
  search: string
  value: readonly FirstAscensionist[]
}

export function useRows({ answer, me, onChange, region, search, value }: FirstAscensionistsPageProps) {
  const [opened] = useState(value)
  const [top, setTop] = useState({ kept: value, search })
  // Only here do those chosen move to the top: on the tap itself the row would leave the finger.
  if (top.search !== search) setTop({ kept: value, search })
  const { groups, left } = rowsOf({
    answer,
    kept: top.kept,
    locale: getLocale(),
    me,
    meWord: m.common_me(),
    opened,
    region,
    search,
    value,
  })
  return {
    arriving: answer === 'arriving',
    groups,
    left,
    nobody: groups.length === 0 && answer !== 'arriving' && search.trim() !== '',
    onToggle: (person: FirstAscensionist) => onChange((latest) => toggled(latest, person, { me, opened, region })),
  }
}
