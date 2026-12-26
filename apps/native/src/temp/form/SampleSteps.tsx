import { Stack } from 'expo-router'
import { useState } from 'react'
import { useLeaveGuard } from '../../forms/useLeaveGuard'
import { StepsContext } from './useSteps'

/** The layout holds the values and the guard, so going back a step asks nothing and leaving the form does. */
export function SampleSteps() {
  const [name, setName] = useState('')
  const [path, setPath] = useState('')
  const guard = useLeaveGuard(name !== '' || path !== '')
  return (
    <StepsContext value={{ ...guard, name, path, setName, setPath }}>
      <Stack.Screen options={{ headerShown: false }} />
      <Stack screenOptions={{ headerBackButtonDisplayMode: 'minimal', headerShadowVisible: false }} />
    </StepsContext>
  )
}
