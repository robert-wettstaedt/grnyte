import { RuleTester } from 'eslint'
import ts from 'typescript-eslint'
import { describe, it } from 'vitest'
import rule from './oneComponentPerModule'

RuleTester.describe = describe
RuleTester.it = it

const tester = new RuleTester({
  languageOptions: { parser: ts.parser as never, parserOptions: { ecmaFeatures: { jsx: true } } },
})

const second = (name: string, first = 'Screen') => [{ data: { first, name }, messageId: 'second' }]
const beside = (code: string) => `export function Screen() { return <Row /> }\n${code}`

tester.run('one-component-per-module', rule, {
  invalid: [
    { code: beside('function Row() { return <View /> }'), errors: second('Row') },
    { code: beside('export const Row = () => <View />'), errors: second('Row') },
    { code: beside('const Row = memo(function Row() { return <View /> })'), errors: second('Row') },
    { code: beside('const Row = React.memo(forwardRef((props, ref) => <View ref={ref} />))'), errors: second('Row') },
    { code: beside('const Row = forwardRef(() => <View />) as GenericRow'), errors: second('Row') },
    { code: beside('const Row = memo(() => <View />) satisfies Shape'), errors: second('Row') },
    { code: beside('class Row extends React.Component { render() { return null } }'), errors: second('Row') },
    { code: beside('class Row extends PureComponent<Props> {}'), errors: second('Row') },
    // Without JSX of their own: `react/no-multi-comp` misses these.
    { code: beside('const Row = ({ children }: Props) => children'), errors: second('Row') },
    { code: beside('function Row() { useEffect(run); return null }'), errors: second('Row') },
    { code: beside('export default () => <View />'), errors: second('the default export') },
    { code: beside('export default memo(() => <View />)'), errors: second('the default export') },
    {
      code: 'export default function () { return <Row /> }\nfunction Row() { return <View /> }',
      errors: second('Row', 'the default export'),
    },
    {
      code: beside('const A = () => <View />, B = () => <View />'),
      errors: [...second('A'), ...second('B')],
    },
  ],
  valid: [
    beside(''),
    // A finished component given a name, a wrapper or the default export is not a second one.
    beside('export default Screen'),
    beside('export default memo(Screen)'),
    beside('const Animated = createAnimatedComponent(View)'),
    beside("const Later = lazy(() => import('./Later'))"),
    beside('const Context = createContext(() => {})'),
    beside('const SIZES = { small: () => 1 }'),
    beside('export function useRow() { return <View /> }'),
    beside('declare function Row(): null'),
    beside('const renderRow = () => <View />'),
    beside('class RowError extends Error {}'),
    beside('export type Row = { id: string }\nexport { type Other } from "./other"'),
    'export const Default = { render: () => <View /> }\nexport const Dark = { render: () => <View /> }',
  ],
})
