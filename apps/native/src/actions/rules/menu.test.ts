import { expect, test } from 'vitest'
import type { ActionScreen, MenuEntry } from './entries'
import { menuGroups, menuItem } from './menu'

test.each<[ActionScreen, string]>([
  ['area', 'Delete area'],
  ['sector', 'Delete area'],
  ['block', 'Delete block'],
  ['parking', 'Delete parking'],
  ['route', 'Delete route'],
])('deleting on a %s screen says what it deletes, in red', (screen, label) => {
  expect(menuItem('delete', screen)).toEqual({ destructive: true, icon: 'trash', label })
})

test.each<[MenuEntry, string]>([
  ['add-parking', 'Add parking'],
  ['edit', 'Edit'],
  ['edit-line', 'Edit line'],
  ['edit-topos', 'Edit topos'],
  ['merge', 'Merge into…'],
  ['move', 'Move to…'],
  ['move-on-map', 'Move on the map'],
  ['reorder-blocks', 'Reorder blocks'],
  ['report', 'Report…'],
])('%s reads "%s" and is not red', (entry, label) => {
  const item = menuItem(entry, 'block')
  expect(item.label).toBe(label)
  expect(item.destructive).toBeUndefined()
})

test.each<[MenuEntry[], MenuEntry[][]]>([
  [
    ['edit', 'merge', 'delete', 'report'],
    [
      ['edit', 'merge'],
      ['delete', 'report'],
    ],
  ],
  [['edit'], [['edit']]],
  [['report'], [['report']]],
  [[], []],
])('%j sets deleting and reporting apart', (entries, groups) => {
  expect(menuGroups(entries)).toEqual(groups)
})
