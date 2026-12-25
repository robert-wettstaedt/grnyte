import { useRouter } from 'expo-router'
import { useEffect } from 'react'

export default function Index() {
  const router = useRouter()
  // The tabs are under this page: `replace`, and so `Redirect`, would put a second set over them.
  useEffect(() => router.dismissTo('/explore'), [router])
  return null
}
