import { ProjectListPage } from '../../../../profile/projects/ProjectListPage'
import { useSignedIn } from '../../../../sync/collections'

/** All of the signed-in person's open projects. */
export default function OpenProjects() {
  return <ProjectListPage account={useSignedIn().account} list="open" />
}
