import type { Tree } from './tree'

/** The languages a thought can be shown in. */
export type ShownLanguage = 'english' | 'tamil'

/** Whether any thought of the tree has a Tamil version. */
export function hasTamilThoughts(tree: Tree): boolean {
  return Object.values(tree.nodesById).some((node) => node.tamil !== undefined)
}

/**
 * The tree with the text of its thoughts in the language. For Tamil, a
 * thought shows its Tamil title and description, and what has no Tamil
 * is shown in English, so nothing goes missing. English returns the tree
 * itself. The result is for drawing only, not for editing.
 */
export function showTreeInLanguage(tree: Tree, language: ShownLanguage): Tree {
  if (language === 'english') return tree

  const nodesById = Object.fromEntries(
    Object.entries(tree.nodesById).map(([nodeId, node]) => [
      nodeId,
      node.tamil
        ? {
            ...node,
            title: node.tamil.title || node.title,
            description: node.tamil.description || node.description,
          }
        : node,
    ]),
  )
  return { ...tree, nodesById }
}
