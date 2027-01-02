import '$lib/components/forms/core/screen.fixture'
import { createTopoEditor } from '$lib/entities/guidebook/topo/editor/editor.svelte'
import { render, screen } from '@testing-library/svelte'
import { expect, it } from 'vitest'
import TopoEditorHud from './TopoEditorHud.svelte'

const hud = (photoOffline: boolean) => {
  const editor = createTopoEditor(() => [])
  editor.topoId = 1
  editor.addLine(4)
  editor.pointType = 'start'
  editor.place(0.5, 0.9)
  render(TopoEditorHud, {
    editor,
    isFullscreen: false,
    linesHidden: false,
    onLeave: () => {},
    onResetZoom: () => {},
    onSave: () => {},
    onToggleFullscreen: () => {},
    photoOffline,
    saving: false,
    viewAtRest: true,
    zoom: 1,
  })
}

const held = () =>
  ['Undo', 'Discard', 'Save'].map((name) => (screen.getByRole('button', { name }) as HTMLButtonElement).disabled)

it('holds undo, discard and save of a dirty topo while its photo is offline', () => {
  hud(true)

  expect(held()).toEqual([true, true, true])
})

it('offers them once the photo is there', () => {
  hud(false)

  expect(held()).toEqual([false, false, false])
})
