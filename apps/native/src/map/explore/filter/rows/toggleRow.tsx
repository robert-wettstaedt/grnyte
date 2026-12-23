import { Switch } from '@expo/ui'

export interface ToggleRowProps {
  /** Takes effect without an "Apply". Material shows a switch for that, and a checkbox for the rest. */
  atOnce?: boolean
  label: string
  onChange: (on: boolean) => void
  testID?: string
  value: boolean
}

/** A choice that is on or off: a switch, as in every form on iOS. Called, not mounted: see `toggleRow.android.tsx`. */
export const toggleRow = ({ label, onChange, testID, value }: ToggleRowProps) => (
  <Switch label={label} onValueChange={onChange} testID={testID} value={value} />
)
