import en from '@grnyte/shared/messages/en'
import { DatabaseSync } from 'node:sqlite'
import { expect, it } from 'vitest'
import { FILE_SQL, toMediaFile, type FileRow } from './files'

const ROW: FileRow = {
  ascent_fk: null,
  bunny_stream_fk: null,
  created_at: '2026-01-02T03:04:05.000Z',
  created_by: 7,
  height: 300,
  id: 'f',
  path: '/1.jpg',
  readiness: null,
  source: null,
  username: 'ada',
  width: 400,
}

it('reads a photo with its shape and uploader', () => {
  expect(toMediaFile(ROW)).toEqual({
    aspect: 4 / 3,
    createdAt: Date.UTC(2026, 0, 2, 3, 4, 5),
    guid: undefined,
    id: 'f',
    ofAscent: false,
    path: '/1.jpg',
    pixels: 120_000,
    readiness: undefined,
    source: undefined,
    uploader: 'ada',
  })
})

it('has no shape without both sizes', () => {
  expect(toMediaFile({ ...ROW, height: null }).aspect).toBeUndefined()
  expect(toMediaFile({ ...ROW, width: 0 }).aspect).toBeUndefined()
})

it('names a deleted uploader, and nobody while the row has not synced', () => {
  expect(toMediaFile({ ...ROW, created_by: null, username: null }).uploader).toBe(en.profile_deleted)
  expect(toMediaFile({ ...ROW, username: null }).uploader).toBeUndefined()
})

it('finds a file whose video and uploader have not synced', () => {
  const db = new DatabaseSync(':memory:')
  db.exec(`create table files (id, path, width, height, created_at, created_by, ascent_fk, bunny_stream_fk);
    create table bunny_streams (id, readiness, source);
    create table users (nid, username);
    insert into files (id, created_by, bunny_stream_fk) values ('f', 7, 'v')`)

  expect(db.prepare(FILE_SQL).all()).toMatchObject([{ id: 'f', readiness: null, username: null }])
})
