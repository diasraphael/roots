import { describe, expect, it } from 'vitest'
import { TREE_NAME_MAX_LENGTH, type Tree, type TreeNode } from '@/models/tree'
import { exportTreeToJson, loadTreeFromJson } from '@/models/treeFile'
import {
  addChildNode,
  createTree,
  getFirstQuestionText,
  getNode,
  toggleNodeCollapsed,
} from '@/models/treeOperations'

function makeTreeWithBranches(): Tree {
  let tree = createTree({
    id: 'original',
    name: 'My Life Universe',
    centerLabel: 'Me',
    firstQuestion: 'Who am I?',
    glowColorId: 'violet',
  })
  tree = addChildNode(tree, tree.firstQuestionNodeId!, {
    id: 'career',
    kind: 'branch',
    title: 'Career',
  })
  tree = addChildNode(tree, 'career', {
    id: 'q1',
    kind: 'question',
    title: 'What do I want?',
  })
  tree = addChildNode(tree, 'q1', {
    id: 'a1',
    kind: 'answer',
    title: 'A new job',
  })
  return toggleNodeCollapsed(tree, 'career')
}

/** Exports a tree, lets the test edit the file's contents, and loads it. */
function loadAfterEditing(edit: (treeData: Record<string, any>) => void) {
  const file = JSON.parse(exportTreeToJson(makeTreeWithBranches()))
  edit(file.tree)
  return loadTreeFromJson(JSON.stringify(file), 'new-id')
}

function expectError(
  result: ReturnType<typeof loadTreeFromJson>,
  message: RegExp,
) {
  expect(result.ok).toBe(false)
  if (!result.ok) expect(result.errorMessage).toMatch(message)
}

describe('saving and loading a tree', () => {
  it('gives back the same tree, with the new id', () => {
    const original = makeTreeWithBranches()

    const result = loadTreeFromJson(exportTreeToJson(original), 'new-id')

    expect(result).toEqual({ ok: true, tree: { ...original, id: 'new-id' } })
  })

  it('keeps the first question as a node under the center', () => {
    const original = makeTreeWithBranches()
    const result = loadTreeFromJson(exportTreeToJson(original), 'loaded')

    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.tree.firstQuestionNodeId).toBe(original.firstQuestionNodeId)
      expect(getFirstQuestionText(result.tree)).toBe('Who am I?')
    }
  })

  it('rejects a first question that is missing', () => {
    expectError(
      loadAfterEditing((treeData) => {
        treeData.firstQuestionNodeId = 'nowhere'
      }),
      /first question is missing/i,
    )
  })

  it('rejects a first question that is not a question under the center', () => {
    expectError(
      loadAfterEditing((treeData) => {
        treeData.firstQuestionNodeId = 'career'
      }),
      /not set up as a question under the center/i,
    )
  })

  describe('a file from the older format', () => {
    /** An older file, which kept the question as text, not as a node. */
    function makeOldFileText(firstQuestion: string): string {
      let tree = createTree({
        id: 'old',
        name: 'Old tree',
        centerLabel: 'Me',
        firstQuestion: '',
        glowColorId: 'gold',
      })
      tree = addChildNode(tree, tree.centerNodeId, {
        id: 'career',
        kind: 'branch',
        title: 'Career',
      })
      return JSON.stringify({
        app: 'roots',
        formatVersion: 1,
        tree: {
          name: tree.name,
          glowColorId: tree.glowColorId,
          firstQuestion,
          centerNodeId: tree.centerNodeId,
          nodesById: tree.nodesById,
        },
      })
    }

    it('turns the question text into a node that holds the branches', () => {
      const result = loadTreeFromJson(makeOldFileText('Who am I?'), 'loaded')

      expect(result.ok).toBe(true)
      if (!result.ok) return
      const { tree } = result
      expect(getFirstQuestionText(tree)).toBe('Who am I?')
      expect(getNode(tree, tree.firstQuestionNodeId!).childIds).toEqual([
        'career',
      ])
      expect(getNode(tree, 'career').parentId).toBe(tree.firstQuestionNodeId)
    })

    it('adds no question node when the old question was empty', () => {
      const result = loadTreeFromJson(makeOldFileText(''), 'loaded')

      expect(result.ok).toBe(true)
      if (result.ok) {
        expect(result.tree.firstQuestionNodeId).toBeNull()
        expect(getNode(result.tree, 'career').parentId).toBe(
          result.tree.centerNodeId,
        )
      }
    })
  })

  it('writes readable JSON that does not include the tree id', () => {
    const text = exportTreeToJson(makeTreeWithBranches())

    expect(text).toContain('\n  "app": "roots"')
    expect(JSON.parse(text).tree.id).toBeUndefined()
  })

  it('loads a large tree quickly', () => {
    const tree = createTree({
      id: 'big',
      name: 'Big',
      centerLabel: 'Me',
      firstQuestion: '',
      glowColorId: 'gold',
    })
    const nodesById: Record<string, TreeNode> = { ...tree.nodesById }
    const centerId = tree.centerNodeId
    const childIds: string[] = []
    for (let number = 0; number < 20_000; number++) {
      const id = `n${number}`
      childIds.push(id)
      nodesById[id] = {
        id,
        parentId: centerId,
        kind: 'idea',
        title: id,
        isCollapsed: false,
        childIds: [],
      }
    }
    nodesById[centerId] = { ...nodesById[centerId], childIds }

    const startedAt = performance.now()
    const result = loadTreeFromJson(
      exportTreeToJson({ ...tree, nodesById }),
      'loaded',
    )

    expect(result.ok).toBe(true)
    expect(performance.now() - startedAt).toBeLessThan(2000)
  })

  it('drops fields it does not know about', () => {
    const result = loadAfterEditing((treeData) => {
      treeData.nodesById.career.secret = 'extra'
    })

    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.tree.nodesById.career).not.toHaveProperty('secret')
    }
  })
})

describe('loading a file that is wrong', () => {
  it('rejects text that is not JSON', () => {
    expectError(loadTreeFromJson('not json', 'x'), /not valid JSON/)
  })

  it('rejects JSON from another app', () => {
    expectError(loadTreeFromJson('{"hello":1}', 'x'), /not a Roots tree file/)
    expectError(loadTreeFromJson('[]', 'x'), /not a Roots tree file/)
  })

  it('rejects a newer file format', () => {
    const file = JSON.parse(exportTreeToJson(makeTreeWithBranches()))
    file.formatVersion = 99

    expectError(loadTreeFromJson(JSON.stringify(file), 'x'), /version 99/)
  })

  it('shortens a tree name that is too long to be saved online', () => {
    const result = loadAfterEditing((treeData) => {
      treeData.name = 'x'.repeat(TREE_NAME_MAX_LENGTH + 50)
    })

    expect(result.ok && result.tree.name).toBe('x'.repeat(TREE_NAME_MAX_LENGTH))
  })

  it('rejects a missing tree name', () => {
    expectError(
      loadAfterEditing((treeData) => delete treeData.name),
      /tree name is missing/i,
    )
  })

  it('rejects an unknown node kind', () => {
    expectError(
      loadAfterEditing(
        (treeData) => (treeData.nodesById.career.kind = 'wizard'),
      ),
      /unknown kind/,
    )
  })

  it('rejects a node stored under a different id', () => {
    expectError(
      loadAfterEditing((treeData) => (treeData.nodesById.career.id = 'other')),
      /different id/,
    )
  })

  it('rejects a missing center node', () => {
    expectError(
      loadAfterEditing((treeData) => (treeData.centerNodeId = 'nope')),
      /center node is missing/i,
    )
  })

  it('rejects a second center node', () => {
    expectError(
      loadAfterEditing(
        (treeData) => (treeData.nodesById.career.kind = 'center'),
      ),
      /more than one center/,
    )
  })

  it('rejects a child that does not exist', () => {
    expectError(
      loadAfterEditing((treeData) =>
        treeData.nodesById.career.childIds.push('ghost'),
      ),
      /does not exist/,
    )
  })

  it('rejects a child that names a different parent', () => {
    expectError(
      loadAfterEditing(
        (treeData) => (treeData.nodesById.a1.parentId = 'career'),
      ),
      /different parent/,
    )
  })

  it('rejects a child listed twice', () => {
    expectError(
      loadAfterEditing((treeData) => treeData.nodesById.q1.childIds.push('a1')),
      /listed as a child twice/,
    )
  })

  it('rejects nodes that are cut off from the center', () => {
    expectError(
      loadAfterEditing((treeData) => {
        // Two nodes that are each other's parent, with no link to the center.
        treeData.nodesById.x = {
          id: 'x',
          parentId: 'y',
          kind: 'idea',
          title: '',
          isCollapsed: false,
          childIds: ['y'],
        }
        treeData.nodesById.y = {
          id: 'y',
          parentId: 'x',
          kind: 'idea',
          title: '',
          isCollapsed: false,
          childIds: ['x'],
        }
      }),
      /not connected to the center/,
    )
  })

  it('handles a node id of "__proto__" without crashing', () => {
    const result = loadAfterEditing((treeData) => {
      const nodes = JSON.parse(JSON.stringify(treeData.nodesById))
      treeData.nodesById = JSON.parse(
        JSON.stringify(nodes).replace(
          /^\{/,
          '{"__proto__":{"id":"__proto__"},',
        ),
      )
    })

    expect(result.ok).toBe(false)
  })
})
