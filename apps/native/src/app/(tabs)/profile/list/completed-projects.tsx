import { ProjectListPage } from '../../../../profile/projects/ProjectListPage'
import { useSignedIn } from '../../../../sync/collections'

/** All of the signed-in person's completed projects. */
export default function CompletedProjects() {
  return <ProjectListPage account={useSignedIn().account} list="completed" />
}
