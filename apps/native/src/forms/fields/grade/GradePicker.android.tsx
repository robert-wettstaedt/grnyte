import { Column, DropdownMenu } from '@expo/ui/jetpack-compose'
import { height, verticalScroll } from '@expo/ui/jetpack-compose/modifiers'
import { useState } from 'react'
import { useWindowDimensions } from 'react-native'
import { m } from '../../../paraglide/messages'
import { useTheme } from '../../../theme/useTheme'
import { menuOptions } from '../choice/menuOptions.android'
import { StepValue } from '../tapped/sheet/StepValue.android'
import { gradeMenu, gradeSteps, type GradeFieldProps } from './grade'
import { GradeChip } from './GradeChip.android'

const MENU_ITEM_HEIGHT = 48

/** As `GradePicker.tsx`. */
export function GradePicker({ easier, ...props }: GradeFieldProps & { easier: boolean }) {
  const { label, name, onChange, value } = props
  const colors = useTheme()
  const [open, setOpen] = useState(false)
  const { index, options, shown } = gradeMenu(props)
  const said = shown || m.form_choose()
  // Half the screen as on iPhone, cut through a grade so that it shows there are more.
  const tall = (Math.floor(useWindowDimensions().height / 2 / MENU_ITEM_HEIGHT) + 0.5) * MENU_ITEM_HEIGHT
  return (
    <StepValue {...gradeSteps(props)}>
      <DropdownMenu expanded={open} onDismissRequest={() => setOpen(false)}>
        <DropdownMenu.Trigger>
          <GradeChip
            easier={easier}
            gradeId={options[index]?.value}
            label={said}
            opens={{ name: `${name}-menu`, onPress: () => setOpen(true), spoken: `${label}, ${said}` }}
          />
        </DropdownMenu.Trigger>
        <DropdownMenu.Items>
          {/* Material's menu takes the whole screen and has no height of its own to set. */}
          <Column modifiers={[height(tall), verticalScroll()]}>
            {menuOptions(options, value, colors.selected, (id) => {
              onChange(id)
              setOpen(false)
            })}
          </Column>
        </DropdownMenu.Items>
      </DropdownMenu>
    </StepValue>
  )
}
