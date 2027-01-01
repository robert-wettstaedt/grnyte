import { useState } from 'react'
import { Keyboard } from 'react-native'
import { useEntering } from '../../../edit/state/entering'
import { useCheck } from '../../check/useCheck'
import { emptyWord, type SheetFieldProps } from './sheet'

/** What both platforms' `SheetField` does: what the row says, whether the sheet is open, and what it does to the field. */
export function useSheet<Value>(props: SheetFieldProps<Value>) {
  const { conflicting, onChange, onOpen, optional, spoken, value, waiting } = props
  const { failed, note } = useCheck(props)
  const [open, setOpen] = useState(false)
  useEntering(props.name, open)
  // Counted to start the control anew: one opened again while it still closes would show its old text.
  const [openings, setOpenings] = useState(0)
  const [cleared, setCleared] = useState(false)
  return {
    canClear: optional === true && value != null,
    clear: () => {
      setCleared(true)
      onChange(undefined)
    },
    failed,
    note,
    // A number that loses the focus and a calendar without a day still report one while the sheet closes.
    onPick: (picked: undefined | Value) => {
      if (!cleared) onChange(picked)
    },
    open,
    openings,
    setOpen,
    show: () => {
      if (waiting) return
      // As in `Sheet`.
      Keyboard.dismiss()
      setCleared(false)
      setOpenings(openings + 1)
      onOpen?.()
      setOpen(true)
    },
    shown: waiting ? '' : value == null ? emptyWord(conflicting) : spoken,
  }
}
