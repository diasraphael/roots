import {
  cleanup,
  fireEvent,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { addChildNode, createTree } from '@/models/treeOperations'
import { exportTreeToJson } from '@/models/treeFile'
import { createMemoryTreeStorage } from '@/storage/memoryTreeStorage'
import { toSavedTree } from '@/storage/savedTree'
import { plantTree, type User } from '@/test/plantTree'
import { renderRoute } from '@/test/renderRoute'
import { downloadTextFile } from '@/utils/downloadTextFile'

// Saving a real file is not possible in tests, so only check what is sent.
vi.mock('@/utils/downloadTextFile', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/utils/downloadTextFile')>()),
  downloadTextFile: vi.fn(),
}))

/** Imports a tree file through the form, and lands on its canvas. */
async function importTree(
  user: User,
  options: { glowColorId: string; thoughtCount: number },
) {
  let tree = createTree({
    id: 'old',
    name: 'Imported',
    centerLabel: 'Me',
    glowColorId: options.glowColorId,
  })
  for (let number = 1; number <= options.thoughtCount; number++) {
    tree = addChildNode(tree, tree.centerNodeId, {
      id: `thought-${number}`,
      kind: 'idea',
      title: `Thought ${number}`,
    })
  }

  await renderRoute('/trees/new')
  await user.click(screen.getByRole('radio', { name: /import/i }))
  await user.upload(
    screen.getByLabelText(/tree file/i),
    new File([exportTreeToJson(tree)], 'tree.json', {
      type: 'application/json',
    }),
  )
  await user.click(screen.getByRole('button', { name: /import tree/i }))
  await screen.findByRole('heading', { name: 'Imported' })
}

describe('TreePage', () => {
  it('shows the tree name and the center, with nothing growing from it yet', async () => {
    const user = userEvent.setup()
    await plantTree(user)

    expect(
      screen.getByRole('heading', { name: 'My Life Universe' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('img', { name: /me, at the center/i }),
    ).toBeInTheDocument()
    // Only branches grow from Me, and a new tree has none yet.
    expect(
      within(screen.getByRole('main')).queryAllByRole('button', {
        name: /^add a thought under/i,
      }),
    ).toHaveLength(0)
    expect(screen.queryByLabelText(/first question/i)).not.toBeInTheDocument()
  })

  it('invites you to add the first branch when there is none', async () => {
    const user = userEvent.setup()
    await plantTree(user)

    await user.click(
      screen.getByRole('button', { name: /add your first branch/i }),
    )
    expect(screen.getByRole('textbox', { name: 'Thought text' })).toHaveValue(
      'New branch',
    )
    await user.keyboard('Career{Enter}')

    expect(screen.getByRole('button', { name: 'Career' })).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /add your first branch/i }),
    ).not.toBeInTheDocument()
  })

  it('undoes and redoes adding the first branch', async () => {
    const user = userEvent.setup()
    await plantTree(user)
    const undo = screen.getByRole('button', { name: 'Undo' })
    const redo = screen.getByRole('button', { name: 'Redo' })
    expect(undo).toBeDisabled()
    expect(redo).toBeDisabled()

    await user.click(
      screen.getByRole('button', { name: /add your first branch/i }),
    )
    await user.keyboard('Career{Enter}')
    expect(undo).toBeEnabled()

    await user.click(undo)
    await user.click(undo)
    expect(
      screen.getByRole('button', { name: /add your first branch/i }),
    ).toBeInTheDocument()
    expect(redo).toBeEnabled()

    await user.click(redo)
    await user.click(redo)
    expect(screen.getByRole('button', { name: 'Career' })).toBeInTheDocument()
  })

  it('downloads the tree as a JSON file', async () => {
    const user = userEvent.setup()
    await plantTree(user)

    await user.click(
      screen.getByRole('button', { name: /download tree as json/i }),
    )

    expect(downloadTextFile).toHaveBeenCalledTimes(1)
    const [fileName, fileText] = vi.mocked(downloadTextFile).mock.calls[0]
    expect(fileName).toBe('my-life-universe.roots.json')
    expect(JSON.parse(fileText).tree.name).toBe('My Life Universe')
  })

  it('has only controls that work', async () => {
    const user = userEvent.setup()
    await plantTree(user)

    for (const name of ['Show map', 'Center the tree', 'Focus']) {
      expect(screen.queryByRole('button', { name })).toBeNull()
    }
    expect(screen.queryByRole('searchbox')).toBeNull()
    expect(screen.queryByRole('search')).toBeNull()
    expect(document.querySelector('[title*="coming soon"]')).toBeNull()
    expect(screen.getByRole('button', { name: 'Universe' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(screen.getByRole('button', { name: 'Deep' })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
  })

  it('zooms in, zooms out and fits the tree to the screen', async () => {
    const user = userEvent.setup()
    await plantTree(user)
    const toolbar = screen.getByRole('toolbar', { name: 'Canvas tools' })
    expect(toolbar).toHaveTextContent('100%')

    await user.click(screen.getByRole('button', { name: 'Zoom in' }))
    expect(toolbar).toHaveTextContent('120%')

    await user.click(screen.getByRole('button', { name: 'Zoom out' }))
    await user.click(screen.getByRole('button', { name: 'Zoom out' }))
    expect(toolbar).toHaveTextContent('83%')

    await user.click(screen.getByRole('button', { name: 'Fit tree to screen' }))
    expect(toolbar).toHaveTextContent('100%')
  })

  it('zooms when pinching on a trackpad, and a plain scroll does not', async () => {
    const user = userEvent.setup()
    await plantTree(user)
    const toolbar = screen.getByRole('toolbar', { name: 'Canvas tools' })

    // Browsers send a pinch as a wheel with Ctrl held. Fingers spreading
    // apart send a negative amount.
    fireEvent.wheel(document.body, { ctrlKey: true, deltaY: -20 })
    expect(toolbar).toHaveTextContent('122%')

    fireEvent.wheel(document.body, { ctrlKey: true, deltaY: 20 })
    expect(toolbar).toHaveTextContent('100%')

    fireEvent.wheel(document.body, { deltaY: 40 })
    expect(toolbar).toHaveTextContent('100%')
  })

  it('zooms only a little for each notch of a mouse wheel', async () => {
    const user = userEvent.setup()
    await plantTree(user)

    // A mouse wheel sends one big amount per notch.
    fireEvent.wheel(document.body, { ctrlKey: true, deltaY: -100 })
    expect(screen.getByRole('toolbar')).toHaveTextContent('122%')
  })

  it('stops zooming at the limits', async () => {
    const user = userEvent.setup()
    await plantTree(user)

    for (let press = 0; press < 20; press++) {
      await user.click(screen.getByRole('button', { name: 'Zoom out' }))
    }
    expect(screen.getByRole('button', { name: 'Zoom out' })).toBeDisabled()
    expect(screen.getByRole('toolbar')).toHaveTextContent('25%')
  })

  it('links the rail to the trees list and the new tree form', async () => {
    const user = userEvent.setup()
    await plantTree(user)

    expect(screen.getByRole('link', { name: 'My Trees' })).toHaveAttribute(
      'href',
      '/trees',
    )
    // The editor item marks the page you are on, and is not a link.
    const rail = screen.getByRole('navigation', { name: 'Trees' })
    const current = rail.querySelector('[aria-current="page"]')
    expect(current).toHaveTextContent('Editor')
    expect(current?.closest('a')).toBeNull()
    expect(screen.getByRole('link', { name: 'New Tree' })).toHaveAttribute(
      'href',
      '/trees/new',
    )
  })

  it('shows the thoughts of an imported tree', async () => {
    const user = userEvent.setup()
    await importTree(user, { glowColorId: 'blue', thoughtCount: 2 })

    expect(
      screen.getByRole('button', { name: 'Thought 1' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Thought 2' }),
    ).toBeInTheDocument()
  })

  it('shows a tree whose glow color is unknown', async () => {
    const user = userEvent.setup()
    await importTree(user, { glowColorId: 'not-a-color', thoughtCount: 0 })

    expect(
      screen.getByRole('heading', { name: 'Imported' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('img', { name: /me, at the center/i }),
    ).toBeInTheDocument()
  })

  it('explains when the tree is not saved in this browser', async () => {
    await renderRoute('/trees/missing')

    expect(
      screen.getByRole('heading', { name: /this tree isn’t here/i }),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /plant a tree/i })).toHaveAttribute(
      'href',
      '/trees/new',
    )
  })
})

describe('TreesPage', () => {
  it('says there are no trees yet', async () => {
    await renderRoute('/trees')
    expect(screen.getByText(/you have no trees yet/i)).toBeInTheDocument()
  })

  it('lists a tree after it is created and links to it', async () => {
    const user = userEvent.setup()
    const router = await plantTree(user)
    const treePath = router.state.location.pathname

    await user.click(screen.getByRole('link', { name: 'My Trees' }))

    expect(
      screen.getByRole('button', { name: 'My Life Universe' }),
    ).toHaveAttribute('aria-current', 'true')
    expect(screen.getByRole('link', { name: 'Open tree' })).toHaveAttribute(
      'href',
      treePath,
    )
  })

  it('shows the chosen tree beside the list, as a picture and in words', async () => {
    const user = userEvent.setup()
    await plantTree(user)
    await user.click(screen.getByRole('button', { name: 'Add branch' }))
    await user.keyboard('Career{Enter}')
    await user.click(screen.getByRole('link', { name: 'My Trees' }))

    const detail = screen.getByRole('article', {
      name: 'My Life Universe, preview',
    })
    expect(
      within(detail).getByRole('heading', { name: 'My Life Universe' }),
    ).toBeInTheDocument()
    expect(within(detail).getByText('1 thought')).toBeInTheDocument()
    const outline = within(detail).getByRole('list', {
      name: 'Thoughts in this tree',
    })
    expect(within(outline).getAllByRole('listitem')).toHaveLength(1)
    expect(outline).toHaveTextContent('Career')
  })

  it('draws the picture so that nothing in it can be used', async () => {
    const user = userEvent.setup()
    await plantTree(user)
    await user.click(screen.getByRole('button', { name: 'Add branch' }))
    await user.keyboard('Career{Enter}')
    await user.click(screen.getByRole('link', { name: 'My Trees' }))

    const detail = screen.getByRole('article', {
      name: 'My Life Universe, preview',
    })
    const picture = detail.querySelector('[inert]')
    expect(picture).not.toBeNull()
    expect(picture?.closest('[aria-hidden="true"]')).not.toBeNull()
    // The cards are in the picture, but hidden from the page's buttons.
    expect(
      within(detail).queryByRole('button', { name: 'Career' }),
    ).not.toBeInTheDocument()
  })

  it('zooms the picture with the buttons, and fits it again', async () => {
    const user = userEvent.setup()
    await plantTree(user)
    await user.click(screen.getByRole('link', { name: 'My Trees' }))
    const tools = screen.getByRole('toolbar', { name: 'Zoom the preview' })
    // The whole tree is in view to begin with, so there is nothing to undo.
    expect(within(tools).getByText('100%')).toBeInTheDocument()
    expect(
      within(tools).getByRole('button', { name: 'Zoom out' }),
    ).toBeDisabled()
    expect(
      within(tools).getByRole('button', { name: 'Fit the whole tree' }),
    ).toBeDisabled()

    await user.click(within(tools).getByRole('button', { name: 'Zoom in' }))
    expect(within(tools).getByText('125%')).toBeInTheDocument()
    await user.click(within(tools).getByRole('button', { name: 'Zoom in' }))
    expect(within(tools).getByText('156%')).toBeInTheDocument()

    await user.click(within(tools).getByRole('button', { name: 'Zoom out' }))
    expect(within(tools).getByText('125%')).toBeInTheDocument()

    await user.click(
      within(tools).getByRole('button', { name: 'Fit the whole tree' }),
    )
    expect(within(tools).getByText('100%')).toBeInTheDocument()
  })

  it('stops zooming in at 400%', async () => {
    const user = userEvent.setup()
    await plantTree(user)
    await user.click(screen.getByRole('link', { name: 'My Trees' }))
    const zoomIn = screen.getByRole('button', { name: 'Zoom in' })

    for (let press = 0; press < 10; press++) await user.click(zoomIn)

    expect(screen.getByText('400%')).toBeInTheDocument()
    expect(zoomIn).toBeDisabled()
  })

  it('zooms the picture when pinching over it, and leaves the rest of the page alone', async () => {
    const user = userEvent.setup()
    await plantTree(user)
    await user.click(screen.getByRole('link', { name: 'My Trees' }))
    const picture = screen
      .getByRole('article', { name: 'My Life Universe, preview' })
      .querySelector('div[aria-hidden="true"]') as HTMLElement

    // Pinching on a trackpad is a wheel with Ctrl held.
    fireEvent.wheel(picture, { ctrlKey: true, deltaY: -10 })
    expect(screen.getByText('111%')).toBeInTheDocument()

    // Elsewhere on the page, the browser's own zoom is left alone.
    const elsewhere = new WheelEvent('wheel', {
      ctrlKey: true,
      deltaY: -10,
      cancelable: true,
      bubbles: true,
    })
    screen.getByRole('heading', { name: 'Your trees' }).dispatchEvent(elsewhere)
    expect(elsewhere.defaultPrevented).toBe(false)
    expect(screen.getByText('111%')).toBeInTheDocument()
  })

  it('starts each tree fully in view', async () => {
    const user = userEvent.setup()
    const storage = createMemoryTreeStorage()
    for (const id of ['first', 'second']) {
      await storage.save(
        toSavedTree(
          createTree({
            id,
            name: `The ${id} tree`,
            centerLabel: 'Me',
            glowColorId: 'gold',
          }),
          new Date(id === 'first' ? '2026-01-01' : '2026-06-01'),
        ),
      )
    }
    await renderRoute('/trees', storage)
    await user.click(await screen.findByRole('button', { name: 'Zoom in' }))
    expect(screen.getByText('125%')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'The first tree' }))

    expect(screen.getByText('100%')).toBeInTheDocument()
  })

  it('switches the picture to the tree that is chosen', async () => {
    const user = userEvent.setup()
    const storage = createMemoryTreeStorage()
    for (const [id, savedAt] of [
      ['first', '2026-01-01T00:00:00Z'],
      ['second', '2026-06-01T00:00:00Z'],
    ]) {
      await storage.save(
        toSavedTree(
          createTree({
            id,
            name: `The ${id} tree`,
            centerLabel: 'Me',
            glowColorId: 'gold',
          }),
          new Date(savedAt),
        ),
      )
    }
    await renderRoute('/trees', storage)
    // The newest is shown first.
    expect(
      await screen.findByRole('article', { name: 'The second tree, preview' }),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'The first tree' }))

    expect(
      screen.getByRole('article', { name: 'The first tree, preview' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Open tree' })).toHaveAttribute(
      'href',
      '/trees/first',
    )
  })

  it('asks before deleting a tree, and keeps it when told to', async () => {
    const user = userEvent.setup()
    await plantTree(user)
    await user.click(screen.getByRole('link', { name: 'My Trees' }))

    await user.click(screen.getByRole('button', { name: 'Delete tree' }))
    expect(
      screen.getByRole('group', { name: 'Delete My Life Universe?' }),
    ).toBeInTheDocument()
    // The safe choice has the focus, and the tree is still in view.
    expect(screen.getByRole('button', { name: 'Keep' })).toHaveFocus()
    expect(
      screen.getByRole('article', { name: 'My Life Universe, preview' }),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Keep' }))
    expect(
      screen.getByRole('button', { name: 'My Life Universe' }),
    ).toBeInTheDocument()

    // Escape also means "never mind".
    await user.click(screen.getByRole('button', { name: 'Delete tree' }))
    await user.keyboard('{Escape}')
    expect(
      screen.getByRole('button', { name: 'My Life Universe' }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('group', { name: 'Delete My Life Universe?' }),
    ).not.toBeInTheDocument()
  })

  it('gives the focus back to the delete button when told to keep the tree', async () => {
    const user = userEvent.setup()
    await plantTree(user)
    await user.click(screen.getByRole('link', { name: 'My Trees' }))
    const deleteButton = () =>
      screen.getByRole('button', { name: 'Delete tree' })

    await user.click(deleteButton())
    await user.click(screen.getByRole('button', { name: 'Keep' }))
    expect(deleteButton()).toHaveFocus()

    await user.click(deleteButton())
    await user.keyboard('{Escape}')
    expect(deleteButton()).toHaveFocus()
  })

  it('shrinks the row away before the tree is gone, for someone who allows motion', async () => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: !query.includes('reduce'),
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }))
    const user = userEvent.setup()
    await plantTree(user)
    await user.click(screen.getByRole('link', { name: 'My Trees' }))

    await user.click(screen.getByRole('button', { name: 'Delete tree' }))
    await user.click(screen.getByRole('button', { name: 'Delete for good' }))

    const row = screen.getByRole('list', { name: 'Saved trees' }).children[0]
    expect(row).toHaveClass('shrink-out')
    expect(row).toHaveAttribute('inert')
    await waitFor(() =>
      expect(screen.getByText(/you have no trees yet/i)).toBeInTheDocument(),
    )
    vi.unstubAllGlobals()
  })

  it('deletes a tree for good, even after a reload', async () => {
    const user = userEvent.setup()
    const storage = createMemoryTreeStorage()
    const router = await renderRoute('/trees/new', storage)
    await user.click(screen.getByRole('button', { name: /create tree/i }))
    await user.click(screen.getByRole('link', { name: 'My Trees' }))

    await user.click(screen.getByRole('button', { name: 'Delete tree' }))
    await user.click(screen.getByRole('button', { name: 'Delete for good' }))

    expect(screen.getByText(/you have no trees yet/i)).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Your trees' })).toHaveFocus()
    expect(router.state.location.pathname).toBe('/trees')

    await waitFor(async () =>
      expect((await storage.list()).records).toHaveLength(0),
    )
    cleanup()
    await renderRoute('/trees', storage)
    expect(screen.getByText(/you have no trees yet/i)).toBeInTheDocument()
  })
})

/** A tree with three branches and a few thoughts under them. */
async function saveDeepTree(storage = createMemoryTreeStorage()) {
  let tree = createTree({
    id: 'deep',
    name: 'Deep tree',
    centerLabel: 'Me',
    glowColorId: 'gold',
  })
  for (const title of ['Purpose', 'Happiness', 'Health']) {
    tree = addChildNode(tree, tree.centerNodeId, {
      id: title,
      kind: 'branch',
      title,
    })
  }
  for (const title of ['Sleep', 'Food']) {
    tree = addChildNode(tree, 'Health', { id: title, kind: 'idea', title })
  }
  tree = addChildNode(tree, 'Purpose', {
    id: 'Meaning',
    kind: 'idea',
    title: 'Meaning',
  })
  await storage.save(toSavedTree(tree, new Date('2026-01-01')))
  return storage
}

describe('TreePage deep view', () => {
  it('opens the deep view from the view switch, on the first branch', async () => {
    const user = userEvent.setup()
    const router = await renderRoute('/trees/deep', await saveDeepTree())

    // The universe shows everything.
    expect(screen.getByRole('button', { name: 'Sleep' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Meaning' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Deep' }))

    expect(screen.getByRole('button', { name: 'Deep' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(router.state.location.search).toBe('?view=deep&branch=Purpose')
    // Purpose is lit, with what is under it, and the others are dimmed.
    expect(screen.getByRole('button', { name: 'Meaning' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Sleep' })).toBeNull()
    expect(
      screen.getByRole('button', { name: 'Look at Health' }),
    ).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Look at Purpose' })).toBeNull()
  })

  it('closes the edit panel when the view changes', async () => {
    const user = userEvent.setup()
    await renderRoute('/trees/deep', await saveDeepTree())

    await user.click(screen.getByRole('button', { name: 'Sleep' }))
    expect(
      screen.getByRole('complementary', { name: 'Edit thought' }),
    ).toBeInTheDocument()

    // Sleep is under Health, which is not the branch lit first.
    await user.click(screen.getByRole('button', { name: 'Deep' }))

    expect(
      screen.queryByRole('complementary', { name: 'Edit thought' }),
    ).toBeNull()
  })

  it('shows the way from the center to the branch', async () => {
    await renderRoute(
      '/trees/deep?view=deep&branch=Health',
      await saveDeepTree(),
    )

    const path = screen.getByRole('navigation', { name: 'Path' })
    expect(
      within(path)
        .getAllByRole('listitem')
        .map((item) => item.textContent),
    ).toEqual(['Me', 'Health'])
    expect(within(path).getByText('Health').closest('li')).toHaveAttribute(
      'aria-current',
      'location',
    )
  })

  it('lights one branch only, and moves to another when it is chosen', async () => {
    const user = userEvent.setup()
    const router = await renderRoute(
      '/trees/deep?view=deep&branch=Health',
      await saveDeepTree(),
    )

    expect(screen.getByRole('button', { name: 'Sleep' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Food' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Meaning' })).toBeNull()

    await user.click(screen.getByRole('button', { name: 'Look at Purpose' }))

    expect(router.state.location.search).toBe('?view=deep&branch=Purpose')
    expect(screen.getByRole('button', { name: 'Meaning' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Sleep' })).toBeNull()
    expect(
      screen.getByRole('button', { name: 'Look at Health' }),
    ).toBeInTheDocument()
    const path = screen.getByRole('navigation', { name: 'Path' })
    expect(within(path).getByText('Purpose')).toBeInTheDocument()
  })

  it('opens the same branch after a reload', async () => {
    const storage = await saveDeepTree()
    await renderRoute('/trees/deep?view=deep&branch=Health', storage)
    expect(screen.getByRole('button', { name: 'Food' })).toBeInTheDocument()

    cleanup()
    await renderRoute('/trees/deep?view=deep&branch=Health', storage)
    expect(screen.getByRole('button', { name: 'Food' })).toBeInTheDocument()
  })

  it('falls back to the first branch when the branch in the address is gone', async () => {
    await renderRoute('/trees/deep?view=deep&branch=gone', await saveDeepTree())

    expect(screen.getByRole('button', { name: 'Meaning' })).toBeInTheDocument()
  })

  it('still edits a thought when it is clicked', async () => {
    const user = userEvent.setup()
    await renderRoute(
      '/trees/deep?view=deep&branch=Health',
      await saveDeepTree(),
    )

    await user.click(screen.getByRole('button', { name: 'Sleep' }))
    const field = screen.getByRole('textbox', { name: 'Thought text' })
    await user.clear(field)
    await user.type(field, 'Rest{Enter}')

    expect(screen.getByRole('button', { name: 'Rest' })).toBeInTheDocument()
  })

  it('shows a new branch as soon as it is added', async () => {
    const user = userEvent.setup()
    const router = await renderRoute(
      '/trees/deep?view=deep&branch=Health',
      await saveDeepTree(),
    )

    await user.click(screen.getByRole('button', { name: 'Add branch' }))

    expect(router.state.location.search).toMatch(/^\?view=deep&branch=./)
    expect(router.state.location.search).not.toContain('Health')
    // Health, which was shown before, is now dimmed beside the new branch.
    expect(
      screen.getByRole('button', { name: 'Look at Health' }),
    ).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Sleep' })).toBeNull()
    expect(
      screen.getByRole('textbox', { name: 'Thought text' }),
    ).toBeInTheDocument()
  })

  it('goes back to the universe and shows every thought again', async () => {
    const user = userEvent.setup()
    const router = await renderRoute(
      '/trees/deep?view=deep&branch=Health',
      await saveDeepTree(),
    )

    await user.click(screen.getByRole('button', { name: 'Universe' }))

    expect(router.state.location.search).toBe('')
    expect(screen.getByRole('button', { name: 'Meaning' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Sleep' })).toBeInTheDocument()
    expect(screen.queryByRole('navigation', { name: 'Path' })).toBeNull()
  })

  it('comes back to the branch that was last looked at', async () => {
    const user = userEvent.setup()
    const router = await renderRoute(
      '/trees/deep?view=deep&branch=Health',
      await saveDeepTree(),
    )

    await user.click(screen.getByRole('button', { name: 'Universe' }))
    await user.click(screen.getByRole('button', { name: 'Deep' }))

    expect(router.state.location.search).toBe('?view=deep&branch=Health')
    expect(screen.getByRole('button', { name: 'Sleep' })).toBeInTheDocument()
  })

  it('shows the center alone in a tree without branches', async () => {
    const user = userEvent.setup()
    await plantTree(user)

    await user.click(screen.getByRole('button', { name: 'Deep' }))

    expect(
      screen.getByRole('img', { name: /me, at the center/i }),
    ).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: 'Path' })).toBeInTheDocument()
  })
})
