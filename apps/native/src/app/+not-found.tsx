import { useRouter } from 'expo-router'
import { useEffect } from 'react'

/** In place of the router's own page, which names the app's files in English. */
export default function NotFound() {
  const router = useRouter()
  useEffect(() => {
    // A link inside the app can name a page it does not have yet: the reader stays where they were.
    if (router.canGoBack()) router.back()
    else router.replace('/')
  }, [router])
  return null
}
