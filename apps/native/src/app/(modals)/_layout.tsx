import { Stack } from 'expo-router'

/** Every form is a page in this stack, which the root layout presents as one modal. A form with steps is a folder with a stack of its own. */
export default function Forms() {
  return <Stack screenOptions={{ headerBackButtonDisplayMode: 'minimal', headerShadowVisible: false }} />
}
