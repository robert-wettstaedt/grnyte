import { HeaderHeightContext } from 'expo-router/react-navigation'
import type { ComponentType } from 'react'
import { SafeAreaInsetsContext } from 'react-native-safe-area-context'
import { FormBody } from '../../FormBody'
import { FieldGroup } from '../group/FieldGroup'
import { CheckContext } from './CheckContext'

/** A field where forms have it. */
export const inForm = (Story: ComponentType) => (
  <SafeAreaInsetsContext.Consumer>
    {(insets) => (
      // Storybook's page starts below the status bar, as a real one below its header.
      <HeaderHeightContext value={insets?.top}>
        <FormBody busy={false} title="Sample form">
          <FieldGroup>
            <Story />
          </FieldGroup>
        </FormBody>
      </HeaderHeightContext>
    )}
  </SafeAreaInsetsContext.Consumer>
)

/** After a press on the action while the field was empty. */
export const pressed = (Story: ComponentType) => (
  <CheckContext value={{ asked: 1, claim: () => false }}>
    <Story />
  </CheckContext>
)
