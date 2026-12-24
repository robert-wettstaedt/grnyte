import { Menu, Picker } from '@expo/ui/swift-ui'
import {
  accessibilityHint,
  accessibilityIdentifier,
  accessibilityLabel,
  fixedSize,
  labelsHidden,
  pickerStyle,
} from '@expo/ui/swift-ui/modifiers'
import { useCheck } from '../check/useCheck'
import { menuOptions } from '../choice/menuOptions'
import { StepButtons } from '../number/StepButtons'
import { FieldRow } from '../tapped/FieldRow'
import { gradeMenu, NONE, type GradeFieldProps } from './grade'
import { GradeChip } from './GradeChip'
import { useEasier } from './useEasier'

/** The web's grade picker: a chip that opens the menu, and the system's stepper for one grade easier or harder. */
export function GradeField(props: GradeFieldProps) {
  const { label, name, onChange, value } = props
  const { failed, note } = useCheck(props)
  const { index, options, rungs, shown } = gradeMenu(props)
  const easier = useEasier(index)
  return (
    <FieldRow failed={failed} label={label} name={name} note={note}>
      <Menu
        label={<GradeChip easier={easier} gradeId={rungs[index]?.id} label={shown} />}
        modifiers={[
          fixedSize(),
          accessibilityLabel(`${label}, ${shown}`),
          accessibilityHint(note ?? ''),
          accessibilityIdentifier(name),
        ]}
      >
        <Picker
          label={label}
          modifiers={[pickerStyle('inline'), labelsHidden()]}
          onSelectionChange={(id: number) => onChange(id === NONE ? undefined : id)}
          selection={value ?? NONE}
        >
          {menuOptions(options)}
        </Picker>
      </Menu>
      {/* Without a transition: iOS cuts a chip that moves until its menu has closed. */}
      {index >= 0 && (
        <StepButtons
          label={label}
          max={rungs.length - 1}
          min={0}
          name={name}
          onChange={(rung) => onChange(rungs[rung]?.id)}
          spoken={shown}
          value={index}
        />
      )}
    </FieldRow>
  )
}
