import { FieldGroup, ListItem, Text } from '@expo/ui'
import type { SettingsArgs } from '@grnyte/shared/entities/membership/user/queue'
import { leading } from '../map/explore/filter/rows/leading'
import { usePickerRow } from '../map/explore/filter/rows/usePickerRow'
import { SheetForm } from '../map/sheet/SheetForm'
import { m } from '../paraglide/messages'
import type { RegionItem } from '../regions/regions'
import { useRows } from '../regions/rows'
import { useBarInset } from '../shell/barInset'
import { useLeaving } from './leaving'

/** As stored: no unit system follows the language. */
export type Settings = Required<SettingsArgs>

interface Props {
  /** The app's language now, which the system decides. */
  language: Settings['contactLocale']
  onChange: (choice: SettingsArgs) => void
  onLanguage: () => void
  onNotifications: () => void
  onRegion: (id: number) => void
  /** The regions the person belongs to. None: no section. */
  regions: readonly RegionItem[]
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
export function SettingsForm({ language, onChange, onLanguage, onNotifications, onRegion, regions, settings }: Props) {
  const pickerRow = usePickerRow()
  const leaving = useLeaving()
  const rows = useRows(regions.some(({ name }) => name == null))
  return (
    <SheetForm bottom={useBarInset()}>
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
          onChange: (contactLocale) => onChange({ contactLocale }),
          options: LANGUAGES,
          value: settings.contactLocale,
        })}
        <FieldGroup.SectionFooter>
          <Text>{m.settings_languageSystem()}</Text>
        </FieldGroup.SectionFooter>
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
      <FieldGroup.Section>
        <ListItem testID="notificationSettings" {...leaving(onNotifications)}>
          {m.settings_notifications()}
        </ListItem>
      </FieldGroup.Section>
      {regions.length > 0 && (
        <FieldGroup.Section title={m.settings_regions()}>
          {regions.map(({ id, name, role = '' }) => (
            <ListItem key={id} testID={`region-${id}`} {...leading(role, () => onRegion(id))}>
              {rows.title(name)}
            </ListItem>
          ))}
        </FieldGroup.Section>
      )}
    </SheetForm>
  )
}
