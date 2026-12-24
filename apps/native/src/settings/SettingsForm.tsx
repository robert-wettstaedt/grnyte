import { FieldGroup } from '@expo/ui'
import type { SettingsArgs } from '@grnyte/shared/entities/membership/user/queue'
import { usePickerRow } from '../map/explore/filter/rows/usePickerRow'
import { SheetForm } from '../map/sheet/SheetForm'
import { m } from '../paraglide/messages'
import { useBarInset } from '../shell/barInset'

/** As stored: no unit system follows the language. */
export type Settings = Required<SettingsArgs>

interface Props {
  onChange: (choice: SettingsArgs) => void
  settings: Settings
}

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

/** The settings page's rows. A choice is reported, never kept here. */
export function SettingsForm({ onChange, settings }: Props) {
  const pickerRow = usePickerRow()
  return (
    <SheetForm bottom={useBarInset()}>
      <FieldGroup.Section title={m.settings_language()}>
        {pickerRow({
          detail: m.settings_languageContactDetail(),
          label: m.settings_languageContact(),
          onChange: (contactLocale) => onChange({ contactLocale }),
          options: LANGUAGES,
          value: settings.contactLocale,
        })}
      </FieldGroup.Section>
      <FieldGroup.Section>
        {pickerRow({
          label: m.settings_gradeScale(),
          onChange: (gradingScale) => onChange({ gradingScale }),
          options: scales(),
          value: settings.gradingScale,
        })}
        {pickerRow({
          label: m.settings_units(),
          onChange: (unit) => onChange({ unitSystem: unit === 'auto' ? null : unit }),
          options: units(),
          value: settings.unitSystem ?? 'auto',
        })}
      </FieldGroup.Section>
    </SheetForm>
  )
}
