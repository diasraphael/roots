import { describe, expect, it } from 'vitest'
import { TREE_NAME_MAX_LENGTH, type Tree, type TreeNode } from '@/models/tree'
import { exportTreeToJson, loadTreeFromJson } from '@/models/treeFile'
import {
  addChildNode,
  createTree,
  getNode,
  toggleNodeCollapsed,
} from '@/models/treeOperations'

function makeTreeWithBranches(): Tree {
  let tree = createTree({
    id: 'original',
    name: 'My Life Universe',
    centerLabel: 'Me',
    glowColorId: 'violet',
  })
  tree = addChildNode(tree, tree.centerNodeId, {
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

  describe('a file from an older format', () => {
    /** A file of version 2, which had the first question as a node. */
    function makeVersion2FileText(
      edit: (treeData: Record<string, any>) => void = () => {},
    ): string {
      let tree = createTree({
        id: 'old',
        name: 'Old tree',
        centerLabel: 'Me',
        glowColorId: 'gold',
      })
      tree = addChildNode(tree, tree.centerNodeId, {
        id: 'question',
        kind: 'question',
        title: 'Who am I?',
      })
      tree = addChildNode(tree, 'question', {
        id: 'career',
        kind: 'branch',
        title: 'Career',
      })
      const treeData = {
        name: tree.name,
        glowColorId: tree.glowColorId,
        firstQuestionNodeId: 'question',
        centerNodeId: tree.centerNodeId,
        nodesById: tree.nodesById,
      }
      edit(treeData)
      return JSON.stringify({ app: 'roots', formatVersion: 2, tree: treeData })
    }

    /** A file of version 1, which had the first question as text. */
    function makeVersion1FileText(firstQuestion: string): string {
      let tree = createTree({
        id: 'old',
        name: 'Old tree',
        centerLabel: 'Me',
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

    it('turns the question node of version 2 into a branch, keeping what is under it', () => {
      const result = loadTreeFromJson(makeVersion2FileText(), 'loaded')

      expect(result.ok).toBe(true)
      if (!result.ok) return
      const { tree } = result
      expect(getNode(tree, tree.centerNodeId).childIds).toEqual(['question'])
      expect(getNode(tree, 'question')).toMatchObject({
        kind: 'branch',
        title: 'Who am I?',
        childIds: ['career'],
      })
      expect(getNode(tree, 'career').parentId).toBe('question')
      expect(tree).not.toHaveProperty('firstQuestionNodeId')
    })

    it('reads a version 2 file that had no question', () => {
      const result = loadTreeFromJson(
        makeVersion2FileText((treeData) => {
          treeData.firstQuestionNodeId = null
          // Without a question node, the branch grows from the center.
          delete treeData.nodesById.question
          treeData.nodesById[treeData.centerNodeId].childIds = ['career']
          treeData.nodesById.career.parentId = treeData.centerNodeId
        }),
        'loaded',
      )

      expect(result.ok).toBe(true)
    })

    it('rejects a version 2 first question that is missing', () => {
      expectError(
        loadTreeFromJson(
          makeVersion2FileText((treeData) => {
            treeData.firstQuestionNodeId = 'nowhere'
          }),
          'x',
        ),
        /not set up as a question under the center/i,
      )
    })

    it('rejects a version 2 first question that is not under the center', () => {
      expectError(
        loadTreeFromJson(
          makeVersion2FileText((treeData) => {
            treeData.firstQuestionNodeId = 'career'
          }),
          'x',
        ),
        /not set up as a question under the center/i,
      )
    })

    it('turns the question text of version 1 into a branch that holds the branches', () => {
      const result = loadTreeFromJson(
        makeVersion1FileText('Who am I?'),
        'loaded',
      )

      expect(result.ok).toBe(true)
      if (!result.ok) return
      const { tree } = result
      const [firstBranch] = getNode(tree, tree.centerNodeId).childIds
      expect(getNode(tree, firstBranch)).toMatchObject({
        kind: 'branch',
        title: 'Who am I?',
        childIds: ['career'],
      })
      expect(getNode(tree, 'career').parentId).toBe(firstBranch)
    })

    it('adds nothing when the question text of version 1 was empty', () => {
      const result = loadTreeFromJson(makeVersion1FileText(''), 'loaded')

      expect(result.ok).toBe(true)
      if (result.ok) {
        expect(getNode(result.tree, 'career').parentId).toBe(
          result.tree.centerNodeId,
        )
      }
    })
  })

  it('saves in the newest format, which has no first question', () => {
    const file = JSON.parse(exportTreeToJson(makeTreeWithBranches()))

    expect(file.formatVersion).toBe(3)
    expect(file.tree).not.toHaveProperty('firstQuestionNodeId')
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
        description: '',
        isCollapsed: false,
        childIds: [],
        tags: [],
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

  it('keeps tags through saving and loading, in order', () => {
    const result = loadAfterEditing((treeData) => {
      treeData.nodesById.career.tags = [
        { label: 'work', note: 'Day job' },
        { label: 'money', note: '' },
      ]
    })

    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.tree.nodesById.career.tags).toEqual([
        { label: 'work', note: 'Day job' },
        { label: 'money', note: '' },
      ])
    }
  })

  it('keeps the Tamil version of a thought through saving and loading', () => {
    const result = loadAfterEditing((treeData) => {
      treeData.nodesById.career.tamil = {
        title: ' தொழில் ',
        description: 'என் வேலை',
      }
    })

    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.tree.nodesById.career.tamil).toEqual({
        title: 'தொழில்',
        description: 'என் வேலை',
      })
    }
  })

  it('loads a thought with an empty Tamil version as one without', () => {
    const result = loadAfterEditing((treeData) => {
      treeData.nodesById.career.tamil = { title: '', description: ' ' }
    })

    expect(result.ok).toBe(true)
    if (result.ok) {
      expect('tamil' in result.tree.nodesById.career).toBe(false)
    }
  })

  it('rejects a Tamil version of a thought that is not text', () => {
    expectError(
      loadAfterEditing((treeData) => {
        treeData.nodesById.career.tamil = { title: 3 }
      }),
      /invalid Tamil version/,
    )
    expectError(
      loadAfterEditing((treeData) => {
        treeData.nodesById.career.tamil = 'தொழில்'
      }),
      /invalid Tamil version/,
    )
  })

  it('keeps the Tamil version of a tag through saving and loading', () => {
    const result = loadAfterEditing((treeData) => {
      treeData.nodesById.career.tags = [
        {
          label: 'work',
          note: 'Day job',
          tamil: { label: 'வேலை', note: 'வேலை' },
        },
        { label: 'money', note: '', tamil: { label: '', note: '' } },
      ]
    })

    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.tree.nodesById.career.tags).toEqual([
        {
          label: 'work',
          note: 'Day job',
          tamil: { label: 'வேலை', note: 'வேலை' },
        },
        { label: 'money', note: '' },
      ])
    }
  })

  it('rejects a Tamil version that is not text', () => {
    expectError(
      loadAfterEditing((treeData) => {
        treeData.nodesById.career.tags = [
          { label: 'work', note: '', tamil: { label: 3 } },
        ]
      }),
      /invalid list of tags/,
    )
  })

  it('reads a tag written as plain text, and one without a note', () => {
    const result = loadAfterEditing((treeData) => {
      treeData.nodesById.career.tags = ['work', { label: 'money' }]
    })

    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.tree.nodesById.career.tags).toEqual([
        { label: 'work', note: '' },
        { label: 'money', note: '' },
      ])
    }
  })

  it('loads a file from before tags with no tags', () => {
    const result = loadAfterEditing((treeData) => {
      for (const node of Object.values<Record<string, unknown>>(
        treeData.nodesById,
      )) {
        delete node.tags
      }
    })

    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.tree.nodesById.career.tags).toEqual([])
    }
  })

  it('cleans the tags of a file and leaves out repeats', () => {
    const result = loadAfterEditing((treeData) => {
      treeData.nodesById.career.tags = [
        { label: ' work ', note: ' Day job ' },
        'Work',
        '',
        '#money',
      ]
    })

    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.tree.nodesById.career.tags).toEqual([
        { label: 'work', note: 'Day job' },
        { label: 'money', note: '' },
      ])
    }
  })

  it('rejects tags that are not a list of text', () => {
    expectError(
      loadAfterEditing((treeData) => {
        treeData.nodesById.career.tags = 'work'
      }),
      /invalid list of tags/,
    )
    expectError(
      loadAfterEditing((treeData) => {
        treeData.nodesById.career.tags = [{ label: 'work', note: 3 }]
      }),
      /invalid list of tags/,
    )
  })

  it('keeps the description through saving and loading', () => {
    const result = loadAfterEditing((treeData) => {
      treeData.nodesById.career.description = 'What I do all day'
    })

    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.tree.nodesById.career.description).toBe('What I do all day')
    }
  })

  it('loads a file from before descriptions with none', () => {
    const result = loadAfterEditing((treeData) => {
      for (const node of Object.values<Record<string, unknown>>(
        treeData.nodesById,
      )) {
        delete node.description
      }
    })

    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.tree.nodesById.career.description).toBe('')
    }
  })

  it('rejects a description that is not text', () => {
    expectError(
      loadAfterEditing((treeData) => {
        treeData.nodesById.career.description = 5
      }),
      /description that is not text/,
    )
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
