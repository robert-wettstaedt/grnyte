import { barHeight } from '@grnyte/shared/entities/guidebook/grade/range'
import type { Column } from './columns'

export const GAP = 4
/** How far a badge below a bar grows with the text size. The columns do not, and it would reach over the card's edge. */
export const BADGE_GROWS = 1.5
/** A badge's width: its ends, and each letter of its grade. */
const PILL = { ends: 16, letter: 8.2 }
/** How far a badge may reach over the chart's edge: the card leaves this much around it, and a little for itself. */
const EDGE = 12
/** A digit above a bar, with a share of the space to the next number. */
const DIGIT = 8.5

/** Whether the grades of two columns have room beside each other. */
type Apart = (a: number, b: number) => boolean

/** Which columns of a chart `width` wide have their grade below them, and which their count above them. */
export function marksOf(columns: Column[], width: number, textScale: number, selected?: number) {
  const counts = columns.map(({ count }) => count)
  const most = Math.max(...counts)
  const pitch = (width + GAP) / columns.length
  const digits = counts.map((count) => String(count).length * DIGIT * textScale)
  const pills = columns.map(({ label }) => (PILL.ends + PILL.letter * label.length) * Math.min(textScale, BADGE_GROWS))
  const widths = pills.map((pill, i) => Math.max(pill, digits[i]))
  const shifts = pills.map((pill, i) => {
    const middle = i * pitch + (pitch - GAP) / 2
    const over = (room: number) => Math.max(0, pill / 2 - EDGE - room)
    return over(middle) - over(width - middle)
  })
  const apart = (a: number, b: number) =>
    Math.abs((a - b) * pitch + shifts[a] - shifts[b]) >= (widths[a] + widths[b]) / 2 + GAP
  const step = Math.ceil((Math.max(...widths) + GAP) / pitch)
  const badges = spread(anchorsOf(counts, most, apart), columns.length, step, apart)
  const allFit = Math.max(...digits) < pitch
  /** A number stands just above its bar, where a taller one beside it can be in the way. */
  const blocked = (index: number) =>
    counts.some(
      (count, other) =>
        barHeight(count, most) > barHeight(counts[index], most) &&
        Math.abs(other - index) * pitch - (pitch - GAP) / 2 < digits[index] / 2,
    )
  return columns.map((_, index) => {
    // The others stay where they are, or grades would come and go all over the chart under a finger that slides.
    const badge = index === selected || (badges.has(index) && (selected == null || apart(index, selected)))
    return {
      badge,
      numbered: allFit || index === selected || (badge && !blocked(index)),
      shift: shifts[index],
    }
  })
}

/** The columns whose grade matters most, as far as they have room: the tallest ones, then the lowest and the highest grade. */
function anchorsOf(counts: number[], most: number, apart: Apart) {
  const tallest = counts.flatMap((count, i) => (count === most ? [i] : []))
  const ends = [counts.findIndex((count) => count > 0), counts.findLastIndex((count) => count > 0)]
  const anchors: number[] = []
  for (const index of [...tallest, ...ends]) if (anchors.every((other) => apart(index, other))) anchors.push(index)
  return anchors.sort((a, b) => a - b)
}

/** The anchors, and evenly between and beside them as many columns as fit `step` apart: as far as the widest grade needs. */
function spread(anchors: number[], count: number, step: number, apart: Apart) {
  const all = new Set(anchors)
  anchors.slice(1).forEach((to, i) => {
    const from = anchors[i]
    // One fewer where a grade at the end moved inward: leaving out a single one would tear a hole.
    for (let parts = Math.floor((to - from) / step); parts > 1; parts--) {
      const places = Array.from({ length: parts + 1 }, (_, part) => Math.round(from + ((to - from) * part) / parts))
      if (!places.slice(1).every((place, before) => apart(place, places[before]))) continue
      for (const place of places) all.add(place)
      break
    }
  })
  const first = anchors[0]
  const last = anchors[anchors.length - 1]
  for (let i = first - step; i >= 0 && apart(i, i + step); i -= step) all.add(i)
  for (let i = last + step; i < count && apart(i, i - step); i += step) all.add(i)
  return all
}
