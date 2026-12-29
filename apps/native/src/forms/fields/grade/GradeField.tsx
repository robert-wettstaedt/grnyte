import { SheetField } from '../tapped/sheet/SheetField'
import { gradeMenu, type GradeFieldProps } from './grade'
import { GradeChip } from './GradeChip'
import { GradePicker } from './GradePicker'
import { useEasier } from './useEasier'

/** A grade as its badge, set in a sheet. */
export function GradeField(props: GradeFieldProps) {
  const { index, options, shown } = gradeMenu(props)
  const easier = useEasier(index)
  return (
    <SheetField
      {...props}
      picker={(onPick) => <GradePicker {...props} easier={easier} onChange={onPick} />}
      spoken={shown}
    >
      <GradeChip easier={easier} gradeId={options[index]?.value} label={shown} />
    </SheetField>
  )
}
