import { act, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createTree } from '@/models/treeOperations'
import { localTreeStorage } from '@/storage/localTreeStorage'
import { toSavedTree } from '@/storage/savedTree'
import { createFakeAuthBackend } from '@/test/fakeAuthBackend'
import { createMemoryTreeTable } from '@/test/memoryTreeTable'
import { renderRouteWithAccounts } from '@/test/renderRoute'

const ada = { id: 'ada-id', email: 'ada@example.com' }
const grace = { id: 'grace-id', email: 'grace@example.com' }

function savedTreeNamed(id: string, name: string) {
  return toSavedTree(
    createTree({
      id,
      name,
      centerLabel: 'Me',
      glowColorId: 'gold',
    }),
  )
}

/** How many trees the browser keeps for someone who is not signed in. */
const treesInBrowser = () =>
  Object.keys(localStorage).filter((key) => key.startsWith('roots.tree.'))
    .length

beforeEach(() => localStorage.clear())
afterEach(() => localStorage.clear())

describe('trees of a signed-in account', () => {
  it('saves a new tree to the account, not to the browser', async () => {
    const user = userEvent.setup()
    const table = createMemoryTreeTable()
    await renderRouteWithAccounts('/trees/new', {
      auth: createFakeAuthBackend(ada),
      treeTable: table,
    })

    await user.click(screen.getByRole('button', { name: /create tree/i }))

    expect(await screen.findByText('Saved to your account')).toBeVisible()
    expect(table.treesOf(ada.id).map((tree) => tree.name)).toEqual([
      'My Life Universe',
    ])
    // Not in the browser's own trees. A copy for opening offline is kept apart.
    expect(
      Object.keys(localStorage).filter((key) => key.startsWith('roots.tree.')),
    ).toEqual([])
  })

  it('lists the trees of the account on any browser', async () => {
    const table = createMemoryTreeTable()
    await table.upsert(ada.id, savedTreeNamed('t1', 'Saved elsewhere'))

    await renderRouteWithAccounts('/trees', {
      auth: createFakeAuthBackend(ada),
      treeTable: table,
    })

    expect(
      await screen.findByRole('button', { name: 'Saved elsewhere' }),
    ).toBeVisible()
  })

  it('does not show the trees of another account', async () => {
    const table = createMemoryTreeTable()
    await table.upsert(grace.id, savedTreeNamed('t1', 'Graces secret'))

    await renderRouteWithAccounts('/trees', {
      auth: createFakeAuthBackend(ada),
      treeTable: table,
    })

    expect(await screen.findByText('You have no trees yet.')).toBeVisible()
    expect(screen.queryByText('Graces secret')).not.toBeInTheDocument()
  })

  it('removes a deleted tree from the account', async () => {
    const user = userEvent.setup()
    const table = createMemoryTreeTable()
    await table.upsert(ada.id, savedTreeNamed('t1', 'Short lived'))
    await renderRouteWithAccounts('/trees', {
      auth: createFakeAuthBackend(ada),
      treeTable: table,
    })

    await user.click(await screen.findByRole('button', { name: 'Delete tree' }))
    await user.click(screen.getByRole('button', { name: 'Delete for good' }))

    await waitFor(() => expect(table.treesOf(ada.id)).toEqual([]))
  })
})

describe('trees when nobody is signed in', () => {
  it('keeps them in this browser, and offers to sign in', async () => {
    const user = userEvent.setup()
    const table = createMemoryTreeTable()
    await renderRouteWithAccounts('/trees/new', {
      auth: createFakeAuthBackend(),
      treeTable: table,
    })

    await user.click(screen.getByRole('button', { name: /create tree/i }))

    expect(await screen.findByText('Saved in this browser')).toBeVisible()
    expect(localStorage.length).toBe(1)
    expect(table.treesOf(ada.id)).toEqual([])
  })

  it('switches to the account when someone signs in', async () => {
    const table = createMemoryTreeTable()
    await table.upsert(ada.id, savedTreeNamed('cloud', 'In the account'))
    await localTreeStorage.save(savedTreeNamed('local', 'In the browser'))
    const auth = createFakeAuthBackend()
    await renderRouteWithAccounts('/trees', { auth, treeTable: table })
    expect(
      await screen.findByRole('button', { name: 'In the browser' }),
    ).toBeVisible()

    await act(async () => auth.signInAs(ada))

    expect(
      await screen.findByRole('button', { name: 'In the account' }),
    ).toBeVisible()
    // The browser's trees are not in the account until you say so.
    expect(
      screen.queryByRole('button', { name: 'In the browser' }),
    ).not.toBeInTheDocument()
    expect(table.treesOf(ada.id).map((tree) => tree.id)).toEqual(['cloud'])
  })
})

describe('adding the trees of this browser to the account', () => {
  it('moves them into the account and out of the browser', async () => {
    const user = userEvent.setup()
    const table = createMemoryTreeTable()
    await localTreeStorage.save(
      savedTreeNamed('local', 'Made before signing in'),
    )
    await renderRouteWithAccounts('/trees', {
      auth: createFakeAuthBackend(ada),
      treeTable: table,
    })
    expect(
      await screen.findByText('1 tree is saved only in this browser.', {
        exact: false,
      }),
    ).toBeVisible()
    expect(
      screen.queryByRole('button', { name: 'Made before signing in' }),
    ).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Add to my account' }))

    expect(
      await screen.findByRole('button', { name: 'Made before signing in' }),
    ).toBeVisible()
    expect(screen.getByRole('status')).toHaveTextContent('Added 1')
    expect(table.treesOf(ada.id).map((tree) => tree.id)).toEqual(['local'])
    expect(treesInBrowser()).toBe(0)
    expect(
      screen.queryByRole('button', { name: 'Add to my account' }),
    ).not.toBeInTheDocument()
  })

  it('keeps a tree safe on this device when the account cannot take it yet', async () => {
    const user = userEvent.setup()
    const table = createMemoryTreeTable()
    table.upsert = async () => {
      throw new Error('offline')
    }
    await localTreeStorage.save(savedTreeNamed('local', 'Stays put'))
    await renderRouteWithAccounts('/trees', {
      auth: createFakeAuthBackend(ada),
      treeTable: table,
    })

    await user.click(
      await screen.findByRole('button', { name: 'Add to my account' }),
    )

    // It is in the account's copy on this device, waiting to be sent, so the
    // browser's own copy is let go.
    expect(await screen.findByRole('status')).toHaveTextContent('Added 1')
    expect(
      await screen.findByRole('button', { name: 'Stays put' }),
    ).toBeVisible()
    expect(treesInBrowser()).toBe(0)
    expect(table.treesOf(ada.id)).toEqual([])
  })

  it('does not offer it when signed out', async () => {
    await localTreeStorage.save(savedTreeNamed('local', 'Just here'))
    await renderRouteWithAccounts('/trees', {
      auth: createFakeAuthBackend(),
      treeTable: createMemoryTreeTable(),
    })

    await screen.findByRole('button', { name: 'Just here' })
    expect(
      screen.queryByRole('button', { name: 'Add to my account' }),
    ).not.toBeInTheDocument()
  })
})
