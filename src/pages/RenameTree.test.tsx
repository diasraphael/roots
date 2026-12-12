import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { createTree } from '@/models/treeOperations'
import { createMemoryTreeStorage } from '@/storage/memoryTreeStorage'
import { toSavedTree } from '@/storage/savedTree'
import { plantTree } from '@/test/plantTree'
import { renderRoute } from '@/test/renderRoute'

async function startRenaming(user: ReturnType<typeof userEvent.setup>) {
  await user.click(
    await screen.findByRole('button', { name: 'My Life Universe' }),
  )
  return screen.getByRole('textbox', { name: 'Tree name' })
}

describe('renaming a tree on the canvas', () => {
  it('shows the name as the heading, with a way to change it', async () => {
    const user = userEvent.setup()
    await plantTree(user)

    const heading = await screen.findByRole('heading', {
      name: 'My Life Universe',
    })
    expect(heading).toBeVisible()
    expect(
      screen.getByRole('button', { name: 'My Life Universe' }),
    ).toHaveAttribute('title', 'Rename tree')
  })

  it('keeps the new name when Enter is pressed, and gives the focus back', async () => {
    const user = userEvent.setup()
    await plantTree(user)
    const field = await startRenaming(user)

    await user.clear(field)
    await user.type(field, 'My Roots{Enter}')

    const button = await screen.findByRole('button', { name: 'My Roots' })
    expect(screen.queryByRole('textbox', { name: 'Tree name' })).toBeNull()
    expect(button).toHaveFocus()
  })

  it('keeps the new name when you click away', async () => {
    const user = userEvent.setup()
    await plantTree(user)
    const field = await startRenaming(user)

    await user.clear(field)
    await user.type(field, 'Elsewhere')
    await user.click(document.body)

    expect(
      await screen.findByRole('button', { name: 'Elsewhere' }),
    ).toBeVisible()
  })

  it('keeps the old name when Escape is pressed', async () => {
    const user = userEvent.setup()
    await plantTree(user)
    const field = await startRenaming(user)

    await user.clear(field)
    await user.type(field, 'Never mind{Escape}')

    expect(
      await screen.findByRole('button', { name: 'My Life Universe' }),
    ).toHaveFocus()
  })

  it('keeps the old name when it is left empty', async () => {
    const user = userEvent.setup()
    await plantTree(user)
    const field = await startRenaming(user)

    await user.clear(field)
    await user.keyboard('{Enter}')

    expect(
      await screen.findByRole('button', { name: 'My Life Universe' }),
    ).toBeVisible()
  })

  it('does not take a name longer than a tree can be saved with', async () => {
    const user = userEvent.setup()
    await plantTree(user)

    expect(await startRenaming(user)).toHaveAttribute('maxlength', '200')
  })

  it('can be undone', async () => {
    const user = userEvent.setup()
    await plantTree(user)
    const field = await startRenaming(user)
    await user.clear(field)
    await user.type(field, 'My Roots{Enter}')
    await screen.findByRole('button', { name: 'My Roots' })

    await user.click(screen.getByRole('button', { name: 'Undo' }))

    expect(
      await screen.findByRole('button', { name: 'My Life Universe' }),
    ).toBeVisible()
  })

  it('is saved, so the new name is still there after a reload', async () => {
    const user = userEvent.setup()
    const storage = createMemoryTreeStorage()
    const router = await renderRoute('/trees/new', storage)
    await user.click(screen.getByRole('button', { name: /create tree/i }))
    const field = await startRenaming(user)
    await user.clear(field)
    await user.type(field, 'My Roots{Enter}')

    await waitFor(async () => {
      const { records } = await storage.list()
      expect(records.map((record) => record.name)).toEqual(['My Roots'])
    })
    expect(router.state.location.pathname).toMatch(/^\/trees\//)
  })
})

describe('renaming a tree in the list of trees', () => {
  async function renderList() {
    const storage = createMemoryTreeStorage()
    for (const [id, name] of [
      ['a', 'First tree'],
      ['b', 'Second tree'],
    ]) {
      await storage.save(
        toSavedTree(
          createTree({
            id,
            name,
            centerLabel: 'Me',
            firstQuestion: '',
            glowColorId: 'gold',
          }),
        ),
      )
    }
    await renderRoute('/trees', storage)
    return storage
  }

  it('renames the tree being looked at, in the list and in the preview', async () => {
    const user = userEvent.setup()
    const storage = await renderList()
    await user.click(await screen.findByRole('button', { name: 'Second tree' }))
    const article = await screen.findByRole('article', {
      name: 'Second tree, preview',
    })

    await user.click(within(article).getByTitle('Rename tree'))
    const field = within(article).getByRole('textbox', { name: 'Tree name' })
    await user.clear(field)
    await user.type(field, 'Renamed{Enter}')

    const list = screen.getByRole('list', { name: 'Saved trees' })
    expect(within(list).getByRole('button', { name: 'Renamed' })).toBeVisible()
    expect(
      within(list).getByRole('button', { name: 'First tree' }),
    ).toBeVisible()
    expect(
      screen.getByRole('article', { name: 'Renamed, preview' }),
    ).toBeVisible()
    await waitFor(async () => {
      const { records } = await storage.list()
      expect(records.map((record) => record.name).sort()).toEqual([
        'First tree',
        'Renamed',
      ])
    })
  })

  it('keeps the name when Escape is pressed', async () => {
    const user = userEvent.setup()
    await renderList()
    await user.click(await screen.findByRole('button', { name: 'Second tree' }))
    const article = await screen.findByRole('article', {
      name: 'Second tree, preview',
    })

    await user.click(within(article).getByTitle('Rename tree'))
    await user.type(
      within(article).getByRole('textbox', { name: 'Tree name' }),
      ' changed{Escape}',
    )

    expect(
      screen.getByRole('article', { name: 'Second tree, preview' }),
    ).toBeVisible()
  })
})
