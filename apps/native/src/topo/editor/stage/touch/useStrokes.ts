import type { TopoEditor } from '@grnyte/shared/topo/editor/session'
import { useEffect, useRef, useState } from 'react'
import type { Point, Size } from '../../../../media/viewer/page/zoom'
import { begin, lift, move, type Aim } from './strokes'
import type { Grab } from './targets'

/** An aim, where its finger is, and how much larger than at fit the photo is seen. */
export interface Aiming extends Aim {
  finger: Point
  scale: number
}

/** Where a finger is: on the stage, and in the photo as it is at fit. Both in dp from the middle. */
export interface Finger {
  on: Point
  photo: Point
}

/** Passes what a finger does on to the editor, one move a frame: each draws the lines again. */
export function useStrokes(editor: TopoEditor, drawn: Size) {
  const [aiming, setAiming] = useState<Aiming>()
  const stroke = useRef<{ at: Point; frame?: number; grab: Grab; next?: Finger; scale: number }>(undefined)

  const step = () => {
    const { current } = stroke
    if (current?.next == null) return
    const { on, photo } = current.next
    const aim = move(editor, current.grab, current.at, photo, drawn)
    Object.assign(current, { at: photo, frame: undefined, next: undefined })
    setAiming(aim && { ...aim, finger: on, scale: current.scale })
  }
  const end = () => {
    const { current } = stroke
    if (current?.frame != null) cancelAnimationFrame(current.frame)
    stroke.current = undefined
    setAiming(undefined)
  }
  useEffect(
    () => () => {
      if (stroke.current?.frame != null) cancelAnimationFrame(stroke.current.frame)
    },
    [],
  )

  return {
    aiming,
    onGrab: (grab: Grab, finger: Finger, scale: number) => {
      stroke.current = { at: finger.photo, grab, scale }
      begin(editor, scale, drawn)
      if (grab.kind !== 'place') return
      stroke.current.next = finger
      step()
    },
    onLift: (finger: Finger, moved: boolean) => {
      const { current } = stroke
      if (current == null) return
      if (moved && current.grab.kind !== 'place') {
        current.next = finger
        step()
      }
      lift(editor, current.grab, finger.photo, moved, drawn)
      end()
    },
    onMove: (finger: Finger) => {
      const { current } = stroke
      if (current == null) return
      current.next = finger
      current.frame ??= requestAnimationFrame(step)
    },
    /** A second finger, or the system, took it away: nothing is placed, and what was moved stays. */
    onStop: () => {
      editor.endStroke()
      end()
    },
  }
}
