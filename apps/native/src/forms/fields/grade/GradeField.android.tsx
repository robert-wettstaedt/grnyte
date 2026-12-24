import {
  AnimatedVisibility,
  Column,
  DropdownMenu,
  EnterTransition,
  ExitTransition,
  Row,
} from '@expo/ui/jetpack-compose'
import { height, padding, verticalScroll } from '@expo/ui/jetpack-compose/modifiers'
import { useState } from 'react'
import { useWindowDimensions } from 'react-native'
import { m } from '../../../paraglide/messages'
import { useTheme } from '../../../theme/useTheme'
import { useCheck } from '../check/useCheck'
import { menuOptions } from '../choice/menuOptions.android'
import { StepButtons } from '../number/StepButtons.android'
import { FieldRow } from '../tapped/FieldRow.android'
import { gradeMenu, NONE, type GradeFieldProps } from './grade'
import { GradeChip } from './GradeChip.android'
import { useEasier } from './useEasier'

/** The height of a menu's item. */
const ITEM = 48

/** As `GradeField.tsx`, with Material's menu and two buttons. */
export function GradeField(props: GradeFieldProps) {
  const { label, name, onChange, value } = props
  const { failed, note } = useCheck(props)
  const colors = useTheme()
  const [open, setOpen] = useState(false)
  const { index, options, rungs, shown } = gradeMenu(props)
  const easier = useEasier(index)
  // Half the screen as on iPhone, cut through a grade so that it shows there are more.
  const tall = (Math.floor(useWindowDimensions().height / 2 / ITEM) + 0.5) * ITEM
  const close = () => setOpen(false)
  return (
    <FieldRow failed={failed} label={label} name={name} note={note}>
      {/* A row of its own: `FieldRow` would add its gap at once, before the buttons have faded in. */}
      <Row verticalAlignment="center">
        <DropdownMenu expanded={open} onDismissRequest={close}>
          <DropdownMenu.Trigger>
            <GradeChip
              easier={easier}
              gradeId={rungs[index]?.id}
              label={shown}
              name={name}
              onPress={() => setOpen(true)}
              spoken={`${label}, ${shown}`}
            />
          </DropdownMenu.Trigger>
          <DropdownMenu.Items>
            {/* Material's menu takes the whole screen and has no height of its own to set. */}
            <Column modifiers={[height(tall), verticalScroll()]}>
              {menuOptions(options, value ?? NONE, colors.selected, (id) => {
                onChange(id === NONE ? undefined : id)
                close()
              })}
            </Column>
          </DropdownMenu.Items>
        </DropdownMenu>
        <AnimatedVisibility
          enterTransition={EnterTransition.fadeIn().plus(EnterTransition.expandHorizontally())}
          exitTransition={ExitTransition.fadeOut().plus(ExitTransition.shrinkHorizontally())}
          visible={index >= 0}
        >
          <Row horizontalArrangement={{ spacedBy: 4 }} modifiers={[padding(4, 0, 0, 0)]}>
            <StepButtons
              down={m.routes_form_gradeEasier()}
              label={label}
              max={rungs.length - 1}
              min={0}
              name={name}
              // The buttons still take a tap while they fade out.
              onChange={(rung) => index >= 0 && onChange(rungs[rung]?.id)}
              spoken={shown}
              up={m.routes_form_gradeHarder()}
              value={index}
            />
          </Row>
        </AnimatedVisibility>
      </Row>
    </FieldRow>
  )
}
