import type { CameraView } from '@grnyte/shared/map/camera'
import { flushSync } from 'svelte'
import { describe, expect, it } from 'vitest'
import { createCamera } from './camera.svelte'

describe('createCamera', () => {
  it('re-runs an effect that reads the owner when the owner changes, not when a move starts or ends', () => {
    const camera = createCamera(14)
    const seen: string[] = []
    let endMove: ((complete: boolean) => void) | undefined
    const view: CameraView = {
      animate: (_, done) => (endMove = done),
      fit: () => {},
      getCenter: () => [0, 0],
      getResolution: () => 1,
      getZoom: () => 10,
    }

    const stop = $effect.root(() => {
      $effect(() => {
        seen.push(`${camera.owner.kind} ${camera.isFollowingLocation}`)
      })
    })
    flushSync()

    camera.applyFocus(view, { center: [48.1, 11.5], zoom: 16 }, null)
    flushSync()
    endMove?.(true)
    flushSync()
    expect(seen).toEqual(['none false'])

    camera.locatePressed(view, null)
    flushSync()
    expect(seen).toEqual(['none false', 'location true'])
    stop()
  })
})
