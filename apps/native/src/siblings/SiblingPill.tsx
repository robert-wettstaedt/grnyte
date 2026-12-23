import type { SheetNav } from '@grnyte/shared/navigation/siblings'
import { Bar } from './Bar'
import { PrimaryAction, type Action } from './PrimaryAction'
import { Steps } from './Steps'

type Props = {
  /** When the person may use it. */
  action?: Action
  /** Slides the bar away: at the map sheet's smallest height. */
  hidden?: boolean
  /** Null while the siblings may not be counted yet, and with nothing to step to. */
  nav?: null | SheetNav
}

/** Steps to the previous or next sibling and holds the screen's primary action. Floats at the bottom of its parent. */
export function SiblingPill({ action, hidden, nav }: Props) {
  return (
    <Bar alignSelf={side(nav != null, action != null)} shown={!hidden && (action != null || nav != null)}>
      <Steps nav={nav} />
      {action != null && <PrimaryAction {...action} />}
    </Bar>
  )
}

function side(steps: boolean, action: boolean) {
  if (steps && action) return 'stretch'
  return steps ? 'flex-start' : 'flex-end'
}
