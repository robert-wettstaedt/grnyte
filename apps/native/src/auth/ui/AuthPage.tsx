import type { ReactElement, ReactNode } from 'react'
import { Platform, useWindowDimensions } from 'react-native'
import { FormButton } from '../../forms/actions/FormButton'
import { CheckContext } from '../../forms/fields/check/CheckContext'
import { FormBody } from '../../forms/FormBody'
import type { useFormCheck } from '../../forms/useFormCheck'
import { ActionButton } from './ActionButton'
import { pinsButton } from './pinned'

/** A page of the signed-out flow: the title and a line under it, the fields, the wide action, then the links. */
export function AuthPage({
  children,
  form,
  links,
  subtitle,
  terms,
  title,
}: {
  children: ReactNode
  /** The page calls the hook, so that its fields' return key can press too. */
  form: ReturnType<typeof useFormCheck>
  /** Quiet buttons below the action. */
  links?: ReactNode
  subtitle: string
  terms?: ReactElement
  title: string
}) {
  const window = useWindowDimensions()
  const pinned = pinsButton(window.height, window.fontScale)
  const { action } = form
  const props = {
    busy: action.busy,
    // As a form's bar: iOS greys the action out, Android takes the press and the fields answer.
    disabled: Platform.OS === 'ios' && action.incomplete,
    label: action.label,
    onPress: form.press,
    testID: 'submit',
  }
  return (
    <FormBody
      busy={action.busy ?? false}
      footer={terms}
      pinned={pinned ? <ActionButton {...props} /> : undefined}
      subtitle={subtitle}
      target={form.target}
      title={title}
    >
      <CheckContext value={form.check}>{children}</CheckContext>
      {!pinned && <FormButton {...props} />}
      {links}
    </FormBody>
  )
}
