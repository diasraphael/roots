import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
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

    const names = (
      await screen.findAllByRole('link', { name: /^The (old|new) tree$/ })
    ).map((link) => link.textContent)
    expect(names).toEqual(['The new tree', 'The old tree'])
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
      screen.queryByRole('link', { name: 'Broken' }),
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
