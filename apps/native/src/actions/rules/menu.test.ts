import { expect, test } from 'vitest'
import type { ActionScreen } from './entries'
import { menuGroups, menuItem, type MenuAction } from './menu'

test.each<[ActionScreen, string]>([
  ['area', 'Delete area'],
  ['sector', 'Delete area'],
  ['block', 'Delete block'],
  ['parking', 'Delete parking'],
  ['route', 'Delete route'],
])('deleting on a %s screen says what it deletes, in red', (screen, label) => {
  expect(menuItem('delete', screen)).toEqual({ destructive: true, icon: 'trash', label })
})

test.each<[MenuAction, string]>([
  ['add-parking', 'Add parking'],
  ['edit', 'Edit'],
  ['edit-line', 'Edit line'],
  ['edit-topos', 'Edit topos'],
  ['merge', 'Merge into…'],
  ['move', 'Move to…'],
  ['move-on-map', 'Move on the map'],
  ['reorder-blocks', 'Reorder blocks'],
  ['report', 'Report…'],
  ['share', 'Share'],
])('%s reads "%s" and is not red', (entry, label) => {
  const item = menuItem(entry, 'block')
  expect(item.label).toBe(label)
  expect(item.destructive).toBeUndefined()
})

test.each<[MenuAction[], MenuAction[][]]>([
  [
    ['edit', 'merge', 'delete', 'report'],
    [
      ['edit', 'merge'],
      ['delete', 'report'],
    ],
  ],
  [['edit'], [['edit']]],
  [
    ['share', 'edit', 'report'],
    [['share'], ['edit'], ['report']],
  ],
  [['share'], [['share']]],
  [['report'], [['report']]],
  [[], []],
])('%j sets sharing, deleting and reporting apart', (entries, groups) => {
  expect(menuGroups(entries)).toEqual(groups)
})
