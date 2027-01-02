import type { Meta, StoryObj } from '@storybook/react-native'
import { useState } from 'react'
import type { RegionItem } from '../regions/regions'
import { SettingsForm, type Settings } from './SettingsForm'

/** Keeps a choice, as the device does. */
function Kept({
  language,
  regions = [],
  start,
}: {
  language: Settings['contactLocale']
  regions?: readonly RegionItem[]
  start: Settings
}) {
  const [settings, setSettings] = useState(start)
  return (
    <SettingsForm
      language={language}
      onChange={(choice) => setSettings({ ...settings, ...choice })}
      onLanguage={() => {}}
      onNotifications={() => {}}
      onRegion={() => {}}
      regions={regions}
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
/** Every select off its default. */
export const Chosen: Story = {
  args: { language: 'de', start: { contactLocale: 'en', gradingScale: 'V', unitSystem: 'imperial' } },
}
/** A member of three regions, one of which has not arrived yet. */
export const Regions: Story = {
  args: {
    language: 'en',
    regions: [
      { id: 2, name: 'Albarracín', role: 'Admin' },
      { id: 3, name: undefined, role: 'Maintainer' },
      { id: 1, name: 'Zillertal', role: 'User' },
    ],
    start: { contactLocale: 'en', gradingScale: 'FB', unitSystem: null },
  },
}
