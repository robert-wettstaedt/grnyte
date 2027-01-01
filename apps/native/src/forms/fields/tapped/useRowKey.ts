import { use, useState } from 'react'
import { CheckContext } from '../check/CheckContext'

/**
 * The `key` of a row's outermost view on iPhone, a new one with each check that brings or takes its error. SwiftUI
 * keeps the height of a row it has just scrolled away, and measures only a new row.
 */
export function useRowKey(failed = false) {
  const check = use(CheckContext)
  const [row, setRow] = useState({ check, failed, times: 0 })
  // Not with the value: the person is using the control then, and a new one would lose its motion or its popover.
  if (row.check !== check) setRow({ check, failed, times: row.times + (failed || row.failed ? 1 : 0) })
  return row.times
}
