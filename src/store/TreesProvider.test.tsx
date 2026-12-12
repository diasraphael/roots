import { act, cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { createTree } from '@/models/treeOperations'
import { createMemoryTreeStorage } from '@/storage/memoryTreeStorage'
import { toSavedTree } from '@/storage/savedTree'
import type { TreeStorage } from '@/storage/TreeStorage'
import TreesProvider from './TreesProvider'
import { useTrees } from './TreesContext'
import { renderRoute } from '@/test/renderRoute'

/** A storage that is shared by two renders, like one browser across a reload. */
async function plantTreeIn(
  storage: TreeStorage,
  user: ReturnType<typeof userEvent.setup>,
) {
  const router = await renderRoute('/trees/new', storage)
  await user.click(screen.getByRole('button', { name: /create tree/i }))
  return router
}

describe('saving trees', () => {
  it('keeps a tree after a reload', async () => {
    const user = userEvent.setup()
    const storage = createMemoryTreeStorage()
    const router = await plantTreeIn(storage, user)
    const treePath = router.state.location.pathname
    await screen.findByText('Saved in this browser')

    // A reload: the page is gone, the storage is not.
    cleanup()
    await renderRoute(treePath, storage)

    expect(
      await screen.findByRole('heading', { name: 'My Life Universe' }),
    ).toBeInTheDocument()
  })

  it('keeps later changes, such as a new branch', async () => {
    const user = userEvent.setup()
    const storage = createMemoryTreeStorage()
    const router = await plantTreeIn(storage, user)
    const treePath = router.state.location.pathname

    await user.click(
      screen.getByRole('button', { name: 'Add a branch from Me' }),
    )
    await user.keyboard('Career{Enter}')
    await screen.findByText('Saved in this browser')

    cleanup()
    await renderRoute(treePath, storage)

    expect(await screen.findByRole('button', { name: 'Career' })).toBeVisible()
  })

  it('lists saved trees in My Trees, the newest first', async () => {
    const storage = createMemoryTreeStorage()
    for (const [id, savedAt] of [
      ['old', '2026-01-01T00:00:00Z'],
      ['new', '2026-06-01T00:00:00Z'],
    ]) {
      await storage.save(
        toSavedTree(
          createTree({
            id,
            name: `The ${id} tree`,
            centerLabel: 'Me',
            firstQuestion: '',
            glowColorId: 'gold',
          }),
          new Date(savedAt),
        ),
      )
    }

    await renderRoute('/trees', storage)

    const rows = await screen.findAllByRole('button', {
      name: /^The (old|new) tree$/,
    })
    expect(rows).toHaveLength(2)
    expect(rows[0]).toHaveAccessibleName('The new tree')
    expect(rows[1]).toHaveAccessibleName('The old tree')
  })

  it('forgets a tree that is deleted', async () => {
    const storage = createMemoryTreeStorage()
    function CreateAndDelete() {
      const { dispatch } = useTrees()
      const tree = createTree({
        id: 'short-lived',
        name: 'Short lived',
        centerLabel: 'Me',
        firstQuestion: '',
        glowColorId: 'gold',
      })
      return (
        <>
          <button onClick={() => dispatch({ type: 'treeCreated', tree })}>
            Create
          </button>
          <button
            onClick={() => dispatch({ type: 'treeDeleted', treeId: tree.id })}
          >
            Delete
          </button>
        </>
      )
    }
    const user = userEvent.setup()
    render(
      <TreesProvider storage={storage}>
        <CreateAndDelete />
      </TreesProvider>,
    )

    await user.click(screen.getByRole('button', { name: 'Create' }))
    await waitFor(async () =>
      expect((await storage.list()).records).toHaveLength(1),
    )

    await user.click(screen.getByRole('button', { name: 'Delete' }))
    await waitFor(async () =>
      expect((await storage.list()).records).toHaveLength(0),
    )
  })

  it('says how many saved trees could not be read', async () => {
    const storage: TreeStorage = {
      ...createMemoryTreeStorage(),
      list: async () => ({ records: [], unreadableCount: 2 }),
    }

    await renderRoute('/trees', storage)

    expect(
      await screen.findByText(
        '2 saved trees could not be read and were left out.',
      ),
    ).toBeInTheDocument()
  })

  it('skips a saved tree whose text is damaged and says so', async () => {
    const storage = createMemoryTreeStorage()
    await storage.save({
      ...toSavedTree(
        createTree({
          id: 'broken',
          name: 'Broken',
          centerLabel: 'Me',
          firstQuestion: '',
          glowColorId: 'gold',
        }),
      ),
      treeJson: '{"app":',
    })

    await renderRoute('/trees', storage)

    expect(
      await screen.findByText(
        '1 saved tree could not be read and was left out.',
      ),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Broken' }),
    ).not.toBeInTheDocument()
  })

  it('still works when saved trees cannot be read at all', async () => {
    const storage: TreeStorage = {
      ...createMemoryTreeStorage(),
      list: async () => {
        throw new Error('No access')
      },
    }

    await renderRoute('/trees', storage)

    expect(
      await screen.findByText(/you have no trees yet/i),
    ).toBeInTheDocument()
  })

  it('shows when a change could not be saved, and recovers on the next one', async () => {
    const user = userEvent.setup()
    let isBroken = true
    const memory = createMemoryTreeStorage()
    const storage: TreeStorage = {
      ...memory,
      save: async (savedTree) => {
        if (isBroken) throw new Error('Full')
        return memory.save(savedTree)
      },
    }

    await plantTreeIn(storage, user)
    expect(await screen.findByText('Could not save')).toBeInTheDocument()

    isBroken = false
    await user.click(
      screen.getByRole('button', { name: 'Add a branch from Me' }),
    )
    await user.keyboard('Career{Enter}')

    await waitFor(() =>
      expect(screen.getByText('Saved in this browser')).toBeInTheDocument(),
    )
  })
})

function makeTree(id: string, name = `Tree ${id}`) {
  return createTree({
    id,
    name,
    centerLabel: 'Me',
    firstQuestion: '',
    glowColorId: 'gold',
  })
}

/** Shows the names of the trees, and has a button to make one. */
function TreeNames({
  onReady,
}: {
  onReady?: (api: ReturnType<typeof useTrees>) => void
}) {
  const trees = useTrees()
  onReady?.(trees)
  return (
    <>
      <p>{trees.isLoaded ? 'Loaded' : 'Loading'}</p>
      <ul>
        {trees.state.treeIds.map((treeId) => (
          <li key={treeId}>
            {trees.state.historiesByTreeId[treeId].present.name}
          </li>
        ))}
      </ul>
    </>
  )
}

describe('saving trees, in detail', () => {
  it('keeps a tree made before the saved trees finished loading', async () => {
    let finishLoading: () => void = () => {}
    const memory = createMemoryTreeStorage()
    await memory.save(toSavedTree(makeTree('saved')))
    const storage: TreeStorage = {
      ...memory,
      list: () =>
        new Promise((resolve) => {
          finishLoading = () => resolve(memory.list())
        }),
    }
    let api: ReturnType<typeof useTrees> | undefined
    render(
      <TreesProvider storage={storage}>
        <TreeNames onReady={(trees) => (api = trees)} />
      </TreesProvider>,
    )

    act(() => api!.dispatch({ type: 'treeCreated', tree: makeTree('quick') }))
    expect(screen.getByText('Loading')).toBeInTheDocument()
    await act(async () => finishLoading())

    expect(await screen.findByText('Loaded')).toBeInTheDocument()
    expect(
      screen.getAllByRole('listitem').map((item) => item.textContent),
    ).toEqual(['Tree quick', 'Tree saved'])
    // Both are in storage, the quick one too.
    await waitFor(async () =>
      expect((await memory.list()).records).toHaveLength(2),
    )
  })

  it('writes a burst of changes once, not once for each', async () => {
    const memory = createMemoryTreeStorage()
    const save = vi.fn(memory.save)
    let api: ReturnType<typeof useTrees> | undefined
    render(
      <TreesProvider storage={{ ...memory, save }}>
        <TreeNames onReady={(trees) => (api = trees)} />
      </TreesProvider>,
    )
    await screen.findByText('Loaded')

    const tree = makeTree('a')
    act(() => {
      api!.dispatch({ type: 'treeCreated', tree })
      for (const title of ['One', 'Two', 'Three']) {
        api!.dispatch({
          type: 'nodeRenamed',
          treeId: 'a',
          nodeId: tree.centerNodeId,
          title,
        })
      }
    })

    await waitFor(() => expect(save).toHaveBeenCalled())
    expect(save).toHaveBeenCalledTimes(1)
    expect(save.mock.calls[0][0].treeJson).toContain('Three')
  })

  it('writes at once when the page is closed, without waiting', async () => {
    const storage = createMemoryTreeStorage()
    let api: ReturnType<typeof useTrees> | undefined
    render(
      <TreesProvider storage={storage}>
        <TreeNames onReady={(trees) => (api = trees)} />
      </TreesProvider>,
    )
    await screen.findByText('Loaded')

    act(() => api!.dispatch({ type: 'treeCreated', tree: makeTree('a') }))
    act(() => {
      window.dispatchEvent(new Event('pagehide'))
    })

    expect((await storage.list()).records).toHaveLength(1)
  })

  describe('when another tab changes the trees', () => {
    async function openWith(
      storage: ReturnType<typeof createMemoryTreeStorage>,
    ) {
      let api: ReturnType<typeof useTrees> | undefined
      const startedListening = vi.spyOn(storage, 'subscribe')
      render(
        <TreesProvider storage={storage}>
          <TreeNames onReady={(trees) => (api = trees)} />
        </TreesProvider>,
      )
      await screen.findByText('Loaded')
      // Starts listening a moment after the trees show. A change announced
      // before that is missed, which a slow machine can run into.
      await waitFor(() => expect(startedListening).toHaveBeenCalled())
      return () => api!
    }

    const names = () =>
      screen.getAllByRole('listitem').map((item) => item.textContent)

    it('shows a tree that was added, one that was renamed, and drops one that was deleted', async () => {
      const storage = createMemoryTreeStorage()
      await storage.save(
        toSavedTree(makeTree('renamed'), new Date('2026-01-01')),
      )
      await storage.save(
        toSavedTree(makeTree('deleted'), new Date('2026-01-02')),
      )
      await openWith(storage)
      expect(names().sort()).toEqual(['Tree deleted', 'Tree renamed'])

      // What the other tab did.
      await storage.save(
        toSavedTree(
          makeTree('renamed', 'Renamed elsewhere'),
          new Date('2026-02-01'),
        ),
      )
      await storage.remove('deleted')
      await storage.save(toSavedTree(makeTree('added'), new Date('2026-02-02')))
      await act(async () => storage.announceChangeFromElsewhere())

      await waitFor(() =>
        expect(names()).toEqual(['Tree added', 'Renamed elsewhere']),
      )
    })

    it('does not mistake a tree made here, not yet written, for a deleted one', async () => {
      const storage = createMemoryTreeStorage()
      const getApi = await openWith(storage)

      act(() =>
        getApi().dispatch({ type: 'treeCreated', tree: makeTree('mine') }),
      )
      // The other tab changes something else before ours is written.
      await act(async () => storage.announceChangeFromElsewhere())

      expect(names()).toEqual(['Tree mine'])
      await waitFor(async () =>
        expect((await storage.list()).records).toHaveLength(1),
      )
    })

    it('does not write back what it just took in', async () => {
      const memory = createMemoryTreeStorage()
      await memory.save(toSavedTree(makeTree('a'), new Date('2026-01-01')))
      const save = vi.fn(memory.save)
      const storage = { ...memory, save, subscribe: memory.subscribe }
      await openWith(storage as typeof memory)

      await memory.save(
        toSavedTree(makeTree('a', 'Changed elsewhere'), new Date('2026-02-01')),
      )
      await act(async () => memory.announceChangeFromElsewhere())
      await waitFor(() =>
        expect(screen.getByText('Changed elsewhere')).toBeInTheDocument(),
      )
      // Give a write the chance to happen, if there were going to be one.
      await new Promise((resolve) => setTimeout(resolve, 600))

      expect(save).not.toHaveBeenCalled()
    })
  })
})
