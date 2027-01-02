import { useLocalSearchParams } from 'expo-router'
import { ProjectListPage } from '../profile/projects/ProjectListPage'
import { TITLES, type ProjectList } from '../profile/projects/sections'
import { PersonGate } from './PersonGate'

/** The page with all open or completed projects of any climber the device holds. */
export function PersonProjects({ list }: { list: ProjectList }) {
  const id = Number(useLocalSearchParams<{ id: string }>().id)
  return (
    <PersonGate id={id} title={TITLES[list]()}>
      {({ account }) => <ProjectListPage account={account} list={list} />}
    </PersonGate>
  )
}
