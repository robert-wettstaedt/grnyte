import type { Meta, StoryObj } from '@storybook/react-native'
import { useState } from 'react'
import { SettingsForm, type Settings } from './SettingsForm'

/** Keeps a choice, as the device does. */
function Kept({ language, start }: { language: Settings['contactLocale']; start: Settings }) {
  const [settings, setSettings] = useState(start)
  return (
    <SettingsForm
      language={language}
      onChange={(choice) => setSettings({ ...settings, ...choice })}
      onLanguage={() => {}}
      onNotifications={() => {}}
      settings={settings}
    />
  )
}

const meta = { component: Kept } satisfies Meta<typeof Kept>
export default meta
type Story = StoryObj<typeof meta>

/** A new account: everything as the server starts it. */
export const Defaults: Story = {
  args: { language: 'en', start: { contactLocale: 'en', gradingScale: 'FB', unitSystem: null } },
}
/** The row is not on the device yet: the real rows stand blank, dimmed and non-interactive. */
export const Waiting: Story = {
  args: { language: 'en', start: { contactLocale: 'en', gradingScale: 'FB', unitSystem: null } },
  render: () => <SettingsForm language="en" onChange={() => {}} onLanguage={() => {}} onNotifications={() => {}} />,
}
/** Every select off its default. */
export const Chosen: Story = {
  args: { language: 'de', start: { contactLocale: 'en', gradingScale: 'V', unitSystem: 'imperial' } },
}
