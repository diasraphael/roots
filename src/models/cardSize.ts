import type { TreeNode } from './tree'

/**
 * How big a thought's card is drawn. A card grows taller with its text, so
 * the layouts need a good guess at its height to leave room for it. The guess
 * leans big, since a little spare room is better than cards over each other.
 */

/** The widths of cards, in pixels. A branch with a description is full width. */
export const THOUGHT_CARD_WIDTH = 192
export const BRANCH_CARD_WIDTH = 224

/** What a card has apart from its text: padding and border, and the icon row. */
const CARD_FRAME_HEIGHT = 18
const ICON_SIZE = 32
const TITLE_LINE_HEIGHT = 18
const DESCRIPTION_LINE_HEIGHT = 15
/** The gap between the title and the description under it. */
const DESCRIPTION_GAP = 4

/**
 * How many characters of the title and description fit on a line. Both sit
 * beside the icon, so they have the same width.
 */
const THOUGHT_TITLE_CHARS = 14
const BRANCH_TITLE_CHARS = 14
const THOUGHT_DESCRIPTION_CHARS = 19
const BRANCH_DESCRIPTION_CHARS = 25

/** How many lines text takes, counting every line a break starts. */
function countLines(text: string, charsPerLine: number): number {
  let lines = 0
  for (const line of text.split('\n')) {
    lines += Math.max(1, Math.ceil(line.length / charsPerLine))
  }
  return lines
}

/** The height of the card of a thought, in pixels. */
export function estimateCardHeight(
  node: Pick<TreeNode, 'kind' | 'title' | 'description'>,
): number {
  const isBranch = node.kind === 'branch'
  const titleLines = countLines(
    node.title,
    isBranch ? BRANCH_TITLE_CHARS : THOUGHT_TITLE_CHARS,
  )
  const titleHeight = Math.max(ICON_SIZE, titleLines * TITLE_LINE_HEIGHT)

  const description = node.description.trim()
  if (description === '') return CARD_FRAME_HEIGHT + titleHeight

  const descriptionLines = countLines(
    description,
    isBranch ? BRANCH_DESCRIPTION_CHARS : THOUGHT_DESCRIPTION_CHARS,
  )
  return (
    CARD_FRAME_HEIGHT +
    titleHeight +
    DESCRIPTION_GAP +
    descriptionLines * DESCRIPTION_LINE_HEIGHT
  )
}
