import { router } from 'expo-router'

/** Opens the viewer on `file`, paging through `files`. */
export const openMedia = (file: { id: string }, files: { id: string }[]) =>
  router.push({ params: { id: file.id, siblings: files.map(({ id }) => id).join() }, pathname: '/media/[id]' })
