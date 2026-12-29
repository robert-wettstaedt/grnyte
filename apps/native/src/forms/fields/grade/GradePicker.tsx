import { Menu, Picker } from '@expo/ui/swift-ui'
import {
  accessibilityIdentifier,
  accessibilityLabel,
  fixedSize,
  labelsHidden,
  pickerStyle,
} from '@expo/ui/swift-ui/modifiers'
import { m } from '../../../paraglide/messages'
import { menuOptions } from '../choice/menuOptions'
import { StepValue } from '../tapped/sheet/StepValue'
import { gradeMenu, gradeSteps, type GradeFieldProps } from './grade'
import { GradeChip } from './GradeChip'

/** The grade between one easier and one harder. It opens a menu to reach a grade far away. */
export function GradePicker({ easier, ...props }: GradeFieldProps & { easier: boolean }) {
  const { label, name, onChange, value } = props
  const { index, options, shown } = gradeMenu(props)
  const said = shown || m.form_choose()
  return (
    <StepValue {...gradeSteps(props)}>
      <Menu
        label={<GradeChip easier={easier} gradeId={options[index]?.value} label={said} opens />}
        modifiers={[fixedSize(), accessibilityLabel(`${label}, ${said}`), accessibilityIdentifier(`${name}-menu`)]}
      >
        <Picker
          label={label}
          modifiers={[pickerStyle('inline'), labelsHidden()]}
          onSelectionChange={onChange}
          selection={value}
        >
          {menuOptions(options)}
        </Picker>
      </Menu>
    </StepValue>
  )
}
