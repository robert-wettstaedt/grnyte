import type { SheetNav } from '@grnyte/shared/navigation/siblings'
import type { Direction } from '../ui/motion/step/travel'
import { Bar } from './Bar'
import { PrimaryAction, type Action } from './PrimaryAction'
import { Steps } from './Steps'

type Props = {
  /** When the person may use it. */
  action?: Action
  /** Over a photo: dark glass and light text, whatever the appearance. iOS only. */
  dark?: boolean
  /** Takes the bar away: at the map sheet's smallest height. */
  hidden?: boolean
  /** Null while the siblings may not be counted yet, and with nothing to step to. */
  nav?: null | SheetNav
  /** Never opens the sibling on top: back leads to where the person came from, not through the siblings. */
  onStep: (href: string, direction: Direction) => void
}

/** Steps to the previous or next sibling and holds the screen's primary action. Floats at the bottom of its parent. */
export function SiblingPill({ action, dark, hidden, nav, onStep }: Props) {
  return (
    <Bar alignSelf={side(nav != null, action != null)} dark={dark} shown={!hidden && (action != null || nav != null)}>
      <Steps dark={dark} nav={nav} onStep={onStep} />
      {action != null && <PrimaryAction {...action} />}
    </Bar>
  )
}

function side(steps: boolean, action: boolean) {
  if (steps && action) return 'stretch'
  return steps ? 'flex-start' : 'flex-end'
}
