import { ESLint } from 'eslint'
import path from 'node:path'
import { expect, it, vi } from 'vitest'

// The first case loads the whole config, which took over 5 s on a busy machine.
vi.setConfig({ testTimeout: 60_000 })

const eslint = new ESLint({ cwd: path.resolve(import.meta.dirname, '../..') })

/** What the repo's own config says about `code` in this file of the native app. */
async function refusals(code: string, file = 'route/NewList.tsx') {
  const [result] = await eslint.lintText(code, { filePath: `apps/native/src/${file}` })
  return result.messages.filter(({ ruleId }) => ruleId === 'no-restricted-syntax').map(({ message }) => message)
}

const FLASH_LIST = [expect.stringContaining('FlashList')]

it.each([
  "import { FlatList } from 'react-native'",
  "import { SectionList } from 'react-native'",
  "import { FlatList as List } from 'react-native-gesture-handler'",
  'export const NewList = () => <Animated.FlatList data={[]} />',
  'export const List = Animated.SectionList',
])('refuses %s', async (code) => {
  expect(await refusals(code)).toEqual(FLASH_LIST)
})

it('refuses one in an index.ts, whose block replaces the options', async () => {
  expect(await refusals("import { FlatList } from 'react-native'", 'route/index.ts')).toEqual(FLASH_LIST)
})

it.each([
  "import type { FlatList } from 'react-native'",
  "import { View, type FlatList } from 'react-native'",
  "import { FlashList } from '@shopify/flash-list'",
])('allows %s', async (code) => {
  expect(await refusals(code)).toEqual([])
})

it.each([
  'ascents/list/AscentList.tsx',
  'feed/emoji/grid/EmojiList.tsx',
  'feed/page/FeedList.tsx',
  'feed/reaction/Reactors.tsx',
  'media/grid/MediaGrid.tsx',
  'media/viewer/PageList.tsx',
])('leaves %s its list, and the other refusals', async (file) => {
  const code = "import { FlatList } from 'react-native'\nexport const title = m.list_title()"
  expect(await refusals(code, file)).toEqual([expect.stringContaining('when the file loads')])
})
