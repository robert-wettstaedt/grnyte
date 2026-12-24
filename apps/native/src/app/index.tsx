import { useRouter } from 'expo-router'
import { useEffect } from 'react'

// Not `Redirect`: it waits for focus, which never comes when a sign-in swaps the stack onto this page.
export default function Index() {
  const router = useRouter()
  useEffect(() => router.replace('/explore'), [router])
  return null
}
