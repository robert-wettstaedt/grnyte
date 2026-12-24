import type { ComponentType } from 'react'
import { FormBody } from '../../FormBody'
import { FieldGroup } from '../group/FieldGroup'
import { CheckContext } from './CheckContext'

/** A field where forms have it. */
export const inForm = (Story: ComponentType) => (
  <FormBody busy={false} title="Sample form">
    <FieldGroup>
      <Story />
    </FieldGroup>
  </FormBody>
)

/** After a press on the action while the field was empty. */
export const pressed = (Story: ComponentType) => (
  <CheckContext value={{ asked: 1, claim: () => false }}>
    <Story />
  </CheckContext>
)
