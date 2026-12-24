import { FilledTonalIconButton, Icon } from '@expo/ui/jetpack-compose'
import { testID } from '@expo/ui/jetpack-compose/modifiers'
import { useLayoutEffect, useRef } from 'react'
import { nativeIcon } from '../../../icons/nativeIcon'
import type { StepButtonsProps } from './number'
import { stepped, within } from './numberText'

/** As `StepButtons.tsx`, with two buttons. */
export function StepButtons({ down, max, min, name, onChange, spoken, step = 1, up, value }: StepButtonsProps) {
  // The next of two fast presses comes before the first one is drawn, so `value` would count only one of them.
  const latest = useRef(value)
  useLayoutEffect(() => void (latest.current = value), [value])
  const press = (presses: -1 | 1) => {
    latest.current = stepped(within({ max, min }, latest.current), presses, { max, min, step })
    onChange(latest.current)
  }
  const said = (action?: string) => [action, spoken].filter(Boolean).join(', ')
  return (
    <>
      <FilledTonalIconButton modifiers={[testID(`${name}-down`)]} onClick={() => press(-1)}>
        <Icon contentDescription={said(down)} source={nativeIcon('minus') as number} />
      </FilledTonalIconButton>
      <FilledTonalIconButton modifiers={[testID(`${name}-up`)]} onClick={() => press(1)}>
        <Icon contentDescription={said(up)} source={nativeIcon('plus') as number} />
      </FilledTonalIconButton>
    </>
  )
}
