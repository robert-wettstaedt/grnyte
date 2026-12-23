import { getGradeColor } from '#theme/colors'
import type { PhrasingContent, Root } from 'mdast'
import { findAndReplace, type FindAndReplaceList, type ReplaceFunction } from 'mdast-util-find-and-replace'
import { type Plugin } from 'unified'

const escapeRegExp = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

const createGradeTokenRegex = (token: string): RegExp => {
  // Capture a safe prefix so we don't need lookbehind (better browser support).
  // Also prevent matching inside larger alphanumeric strings.
  const escaped = escapeRegExp(token)
  return new RegExp(`(^|[^0-9A-Za-z])(${escaped})(?![0-9A-Za-z+-])`, 'gi')
}

export interface MarkdownGrade {
  FB: null | string | undefined
  id: number
  V: null | string | undefined
}

declare module 'mdast' {
  interface StrongData {
    /** A reference whose name is still on its way. */
    arriving?: boolean
    /** Which grade a badge names, for a renderer that draws it without the HTML properties. */
    gradeId?: number
    hName?: string
    hProperties?: Record<string, string | string[]>
    /** The label of a reference that is gone or not on this device, not a name. */
    missing?: boolean
  }
}

interface RemarkGradesOptions {
  grades?: readonly MarkdownGrade[]
}

export const remarkGrades: Plugin<[RemarkGradesOptions?], Root> = ({ grades } = {}) => {
  const makeBadge = (label: string, grade: MarkdownGrade): PhrasingContent => {
    return {
      children: [{ type: 'text', value: label }],
      data: {
        gradeId: grade.id,
        hName: 'span',
        hProperties: {
          className: ['badge', 'font-semibold', 'text-white'],
          style: `background: ${getGradeColor(grade)}`,
        },
      },
      type: 'strong',
    }
  }

  const replaceWithGrade = (label: string, grade: MarkdownGrade): ReplaceFunction => {
    return (...args) => {
      const prefix = typeof args[1] === 'string' ? (args[1] as string) : ''
      const badge = makeBadge(label, grade)
      return prefix.length > 0 ? [{ type: 'text', value: prefix }, badge] : [badge]
    }
  }

  return (tree) => {
    const isBadge = (node: unknown): boolean => {
      const maybeNode = node as {
        data?: { hName?: unknown; hProperties?: { className?: unknown } }
      }

      if (maybeNode?.data?.hName !== 'span') {
        return false
      }

      const className = maybeNode.data?.hProperties?.className
      return Array.isArray(className) ? className.includes('badge') : className === 'badge'
    }

    const replacements = [...(grades ?? [])].reverse().flatMap((grade) => {
      const arr: FindAndReplaceList = []

      // Skip blank tokens: an empty grade label (e.g. a V-only grade row where
      // `FB` is '') would build a zero-width regex that matches everywhere and
      // sends `findAndReplace` into an infinite loop once a badge is inserted.
      const pushToken = (token: string, replace: ReplaceFunction) => {
        if (token.trim().length > 0) {
          arr.push([createGradeTokenRegex(token), replace])
        }
      }

      if (grade.FB != null) {
        const fb = grade.FB
        const replaceFB = replaceWithGrade(fb, grade)
        pushToken(fb, replaceFB)
        pushToken(fb.replaceAll(/\s/g, ''), replaceFB)

        // Strip the scale only if a letter survives: a bare "4+" or "5" would badge prose
        // like "4+ Stunden".
        const short = fb.split(/\s+/).at(1) ?? ''
        if (/\p{L}/u.test(short)) {
          pushToken(short, replaceFB)
        }
      }

      if (grade.V != null) {
        pushToken(grade.V, replaceWithGrade(grade.V, grade))
      }

      return arr
    })

    findAndReplace(tree, replacements, { ignore: isBadge })
  }
}
