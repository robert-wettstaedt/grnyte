import { router } from 'expo-router'

/** Opens the viewer on `file`, paging through these files or the whole logbook of a climber. */
export const openMedia = (file: { id: string }, pages: { climber: number } | { id: string }[]) =>
  router.push({
    params: { id: file.id, ...('climber' in pages ? pages : { siblings: pages.map(({ id }) => id).join() }) },
    pathname: '/media/[id]',
  })
