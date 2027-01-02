import { ProjectListPage } from '../../../../profile/projects/ProjectListPage'

/** All of the signed-in person's open projects. */
export default function OpenProjects() {
  return <ProjectListPage list="open" />
}
