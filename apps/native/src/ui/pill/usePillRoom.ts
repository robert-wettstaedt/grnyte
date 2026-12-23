import { createContext, use, useEffect } from 'react'

export const PillRoomContext = createContext<(room: number) => void>(() => undefined)

/** Moves this screen's pill down by `room`, for what the screen itself draws at its top. */
export function usePillRoom(room: number) {
  const setRoom = use(PillRoomContext)
  useEffect(() => {
    setRoom(room)
    return () => setRoom(0)
  }, [room, setRoom])
}
