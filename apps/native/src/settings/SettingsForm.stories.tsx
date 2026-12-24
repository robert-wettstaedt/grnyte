import type { Meta, StoryObj } from '@storybook/react-native'
import { useState } from 'react'
import { SettingsForm, type Settings } from './SettingsForm'

/** Keeps a choice, as the device does. */
function Kept({ start }: { start: Settings }) {
  const [settings, setSettings] = useState(start)
  return <SettingsForm onChange={(choice) => setSettings({ ...settings, ...choice })} settings={settings} />
}

const meta = { component: Kept } satisfies Meta<typeof Kept>
export default meta
type Story = StoryObj<typeof meta>

/** A new account: everything as the server starts it. */
export const Defaults: Story = {
  args: { start: { contactLocale: 'en', gradingScale: 'FB', unitSystem: null } },
}
/** Every select off its default. */
export const Chosen: Story = {
  args: { start: { contactLocale: 'de', gradingScale: 'V', unitSystem: 'imperial' } },
}
