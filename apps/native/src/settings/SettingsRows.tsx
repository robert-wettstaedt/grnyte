import { FieldGroup, ListItem, Text } from '@expo/ui'
import type { SettingsArgs } from '@grnyte/shared/entities/membership/user/queue'
import { usePickerRow } from '../map/explore/filter/rows/usePickerRow'
import { m } from '../paraglide/messages'
import { useLeaving } from './leaving'
import type { Settings } from './SettingsForm'

// Each language in its own name, as pickers do.
const LANGUAGES = [
  { label: 'English', value: 'en' },
  { label: 'Deutsch', value: 'de' },
] as const
const scales = () =>
  [
    { label: m.settings_gradeScaleFB(), value: 'FB' },
    { label: m.settings_gradeScaleV(), value: 'V' },
  ] as const
const units = () =>
  [
    { label: m.settings_unitsAuto(), value: 'auto' },
    { label: m.settings_unitsMetric(), value: 'metric' },
    { label: m.settings_unitsImperial(), value: 'imperial' },
  ] as const
const unitChoice = (settings?: Settings) => (settings ? (settings.unitSystem ?? 'auto') : undefined)

/** The settings page's sections. A choice is reported, never kept here. */
export function SettingsRows({
  language,
  onChange,
  onLanguage,
  onNotifications,
  settings,
}: {
  language: Settings['contactLocale']
  onChange: (choice: SettingsArgs) => void
  onLanguage: () => void
  onNotifications: () => void
  settings?: Settings
}) {
  const pickerRow = usePickerRow()
  const leaving = useLeaving()
  const report = (choice: SettingsArgs) => {
    if (settings) onChange(choice)
  }
  return (
    <>
      <FieldGroup.Section title={m.settings_language()}>
        <ListItem
          testID="appLanguage"
          {...leaving(onLanguage, LANGUAGES.find(({ value }) => value === language)?.label)}
        >
          {m.settings_app()}
        </ListItem>
        {pickerRow({
          detail: m.settings_languageContactDetail(),
          label: m.settings_languageContact(),
          onChange: (contactLocale) => report({ contactLocale }),
          options: LANGUAGES,
          value: settings?.contactLocale,
        })}
        <FieldGroup.SectionFooter>
          <Text>{m.settings_languageSystem()}</Text>
        </FieldGroup.SectionFooter>
      </FieldGroup.Section>
      <FieldGroup.Section>
        {pickerRow({
          label: m.settings_gradeScale(),
          onChange: (gradingScale) => report({ gradingScale }),
          options: scales(),
          value: settings?.gradingScale,
        })}
        {pickerRow({
          label: m.settings_units(),
          onChange: (unit) => report({ unitSystem: unit === 'auto' ? null : unit }),
          options: units(),
          value: unitChoice(settings),
        })}
      </FieldGroup.Section>
      <FieldGroup.Section>
        <ListItem testID="notificationSettings" {...leaving(onNotifications)}>
          {m.settings_notifications()}
        </ListItem>
      </FieldGroup.Section>
    </>
  )
}
