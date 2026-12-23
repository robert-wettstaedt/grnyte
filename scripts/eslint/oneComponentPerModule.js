/** A function, or one handed to `memo` or `forwardRef`. A call on a finished component defines nothing new. */
const isFunctionComponent = (node) => {
  if (/^TS(As|Satisfies)Expression$/.test(node?.type)) return isFunctionComponent(node.expression)
  if (node?.type !== 'CallExpression') return /^(Arrow)?Function/.test(node?.type)
  const callee = node.callee.property?.name ?? node.callee.name
  return /^(memo|forwardRef)$/.test(callee) && isFunctionComponent(node.arguments[0])
}

const isClassComponent = (node) =>
  node.type === 'ClassDeclaration' && /Component$/.test(node.superClass?.property?.name ?? node.superClass?.name)

/** The PascalCase name tells a component from a hook or a helper; a default export may have none. */
const isNamedAsComponent = (node) => /^[A-Z]/.test(node.id?.name) || node.parent.type === 'ExportDefaultDeclaration'

const isComponent = (node) =>
  isClassComponent(node) || (isNamedAsComponent(node) && isFunctionComponent(node.init ?? node))

const definitionsOf = (statement) => {
  const node = statement.declaration ?? statement
  return node.declarations ?? [node]
}

const nameOf = (node) => node.id?.name ?? 'the default export'

export default {
  create: (context) => ({
    Program(program) {
      const [first, ...rest] = program.body.flatMap(definitionsOf).filter(isComponent)
      for (const node of rest) {
        context.report({
          data: { first: nameOf(first), name: nameOf(node) },
          messageId: 'second',
          node: node.id ?? node,
        })
      }
    },
  }),
  meta: {
    messages: {
      second:
        "Move '{{name}}' into its own module: this one already defines '{{first}}'. If that overfills the folder, split the folder by topic.",
    },
    schema: [],
    type: 'suggestion',
  },
}
