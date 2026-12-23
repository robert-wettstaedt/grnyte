import { deviceSchema } from '@grnyte/shared/powersync/localTables'
import { PowerSyncContext } from '@powersync/react'
import { PowerSyncDatabase } from '@powersync/react-native'
import type { Meta, StoryObj } from '@storybook/react-native'
import { Markdown } from './Markdown'
import { onPage } from './text/onPage'

// A database of its own that never connects: what it does not hold stays on its way ("…").
const database = new PowerSyncDatabase({ database: { dbFilename: 'markdown-story.sqlite' }, schema: deviceSchema })
void database.writeTransaction(async (tx) => {
  for (const table of ['areas', 'blocks', 'grades', 'routes', 'users']) await tx.execute(`delete from ${table}`)
  await tx.execute(`insert into areas (id, nid, name) values ('a', 1, 'Nordwand')`)
  await tx.execute(`insert into blocks (id, nid, name, "order") values ('b', 3, '', 4)`)
  await tx.execute(`insert into grades (id, nid, "FB", "V") values ('g', 10, 'FB 6A', 'V3')`)
  await tx.execute(`insert into routes (id, nid, name) values ('r', 12, 'Łysa Góra')`)
  await tx.execute(`insert into users (id, nid, username) values ('u', 7, 'anna')`)
})

const meta = {
  args: { markdown: '!routes:12! (6A) on !blocks:3! in !areas:1!, says !users:7!. Not here yet: !routes:99!.' },
  component: Markdown,
  decorators: [
    ...onPage,
    (Story) => (
      <PowerSyncContext.Provider value={database}>
        <Story />
      </PowerSyncContext.Provider>
    ),
  ],
} satisfies Meta<typeof Markdown>
export default meta

type Story = StoryObj<typeof meta>

export const NamedFromTheDevice: Story = {}
export const Preview: Story = { args: { preview: true } }
