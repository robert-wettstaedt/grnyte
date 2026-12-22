import { Debug } from '../temp/debug/Debug'
import { SignOutButton } from '../temp/signin/SignOutButton'

export default function Index() {
  return <Debug signOut={<SignOutButton />} />
}
