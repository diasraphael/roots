import { useId, useMemo } from 'react'
import { getChildKindDetails } from '@/data/nodeKinds'
import type { ChildNodeKind, Tree } from '@/models/tree'

type TreeOutlineProps = {
  tree: Tree
}

type OutlineItem = {
  id: string
  title: string
  kindLabel: string
  depth: number
}

/** Indenting stops here, so a very deep tree does not run off the page. */
const MAX_INDENTED_DEPTH = 8

/**
 * Every thought in reading order, parents before their children, including
 * the ones a collapsed branch hides on the canvas.
 */
function listThoughts(tree: Tree): OutlineItem[] {
  const items: OutlineItem[] = []
  // A stack instead of recursion, so a very deep tree cannot overflow.
  const toVisit = [...tree.nodesById[tree.centerNodeId].childIds]
    .reverse()
    .map((id) => ({ id, depth: 0 }))

  while (toVisit.length > 0) {
    const { id, depth } = toVisit.pop()!
    const node = tree.nodesById[id]
    items.push({
      id,
      title: node.title,
      kindLabel: getChildKindDetails(node.kind as ChildNodeKind).label,
      depth,
    })
    for (let index = node.childIds.length - 1; index >= 0; index--) {
      toVisit.push({ id: node.childIds[index], depth: depth + 1 })
    }
  }
  return items
}

/** What is in a tree, as a list of words you can read and scroll. */
export default function TreeOutline({ tree }: TreeOutlineProps) {
  const headingId = useId()
  const thoughts = useMemo(() => listThoughts(tree), [tree])

  return (
    <section aria-labelledby={headingId}>
      <h3
        id={headingId}
        className="text-xs font-semibold tracking-[0.2em] text-slate-400 uppercase sm:text-[9px]"
      >
        What is inside
      </h3>

      {thoughts.length === 0 ? (
        <p className="mt-2 text-sm text-slate-400">
          Nothing has grown from the center yet.
        </p>
      ) : (
        // Focusable, so the keyboard can scroll it when it is long.
        <ul
          tabIndex={0}
          aria-label="Thoughts in this tree"
          className="mt-2 max-h-52 space-y-1 overflow-auto rounded-xl border border-white/10 bg-white/5 p-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-300"
        >
          {thoughts.map(({ id, title, kindLabel, depth }) => (
            <li
              key={id}
              style={{
                paddingLeft: Math.min(depth, MAX_INDENTED_DEPTH) * 16,
              }}
              className="text-sm text-slate-100"
            >
              <span className="mr-2 text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
                {kindLabel}
              </span>
              {title}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
