import type { Meta, StoryObj } from '@storybook/react-native'
import { COUNTS, GRADES } from '../../map/explore/filter/fixture'
import { GroupPage } from '../../ui/group.fixture'
import { GradeVotes } from './GradeVotes'

const [FIVE_PLUS, SIX_A, SIX_A_PLUS, SIX_B, , SIX_C] = GRADES.slice(1).map(({ id }) => id)

const meta = {
  args: {
    countByGrade: new Map([
      [FIVE_PLUS, 1],
      [SIX_A, 6],
      [SIX_A_PLUS, 4],
      [SIX_B, 2],
      [SIX_C, 1],
    ]),
    grades: GRADES,
    original: SIX_A_PLUS,
    scale: 'FB',
  },
  component: GradeVotes,
  decorators: [
    (Story) => (
      <GroupPage>
        <Story />
      </GroupPage>
    ),
  ],
} satisfies Meta<typeof GradeVotes>
export default meta

type Story = StoryObj<typeof meta>

export const Typical: Story = {}
/** Not every grade has room for its badge. */
export const ManyGrades: Story = { args: { countByGrade: COUNTS } }
/** Grades with one name share a bar. */
export const VScale: Story = { args: { countByGrade: COUNTS, scale: 'V' } }
export const FewGrades: Story = {
  args: {
    countByGrade: new Map([
      [SIX_A, 3],
      [SIX_B, 1],
    ]),
  },
}
export const OneVote: Story = { args: { countByGrade: new Map([[SIX_A, 1]]) } }
export const NoOriginal: Story = { args: { original: undefined } }
export const NoVotes: Story = { args: { countByGrade: new Map() } }
export const NotKnown: Story = { args: { countByGrade: new Map(), note: { title: 'Not downloaded' } } }
export const Loading: Story = { args: { countByGrade: new Map(), loading: true } }
