import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { addChildNode, createTree } from '@/models/treeOperations'
import { exportTreeToJson } from '@/models/treeFile'
import { createMemoryTreeStorage } from '@/storage/memoryTreeStorage'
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
    firstQuestion: '',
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
  it('shows the tree name, the center and the first question', async () => {
    const user = userEvent.setup()
    await plantTree(user)

    expect(
      screen.getByRole('heading', { name: 'My Life Universe' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('img', { name: /me, at the center/i }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', {
        name: /^who am i, and what is my purpose/i,
      }),
    ).toBeInTheDocument()
    expect(
      screen.queryByText(/not sure where to start/i),
    ).not.toBeInTheDocument()
  })

  it('invites you to ask a first question when there is none', async () => {
    const user = userEvent.setup()
    await plantTree(user, { firstQuestion: '' })

    expect(
      screen.getByRole('button', { name: /ask your first question/i }),
    ).toBeInTheDocument()
    expect(screen.getByText(/not sure where to start/i)).toBeInTheDocument()
  })

  it('uses a suggestion as the first question', async () => {
    const user = userEvent.setup()
    await plantTree(user, { firstQuestion: '' })

    await user.click(
      screen.getByRole('button', { name: /^what am i afraid of/i }),
    )

    expect(
      screen.getByRole('button', { name: /^what am i afraid of/i }),
    ).toBeInTheDocument()
    expect(
      screen.queryByText(/not sure where to start/i),
    ).not.toBeInTheDocument()
  })

  it('lets you type your own first question', async () => {
    const user = userEvent.setup()
    await plantTree(user, { firstQuestion: '' })

    await user.click(
      screen.getByRole('button', { name: /ask your first question/i }),
    )
    await user.type(
      screen.getByLabelText('First question'),
      'Where am I going?{Enter}',
    )

    expect(
      screen.getByRole('button', { name: 'Where am I going?' }),
    ).toBeInTheDocument()
  })

  it('cancels typing a question with Escape', async () => {
    const user = userEvent.setup()
    await plantTree(user, { firstQuestion: '' })

    await user.click(
      screen.getByRole('button', { name: /ask your first question/i }),
    )
    await user.type(screen.getByLabelText('First question'), 'Draft{Escape}')

    expect(
      screen.getByRole('button', { name: /ask your first question/i }),
    ).toBeInTheDocument()
  })

  it('undoes and redoes changing the question', async () => {
    const user = userEvent.setup()
    await plantTree(user, { firstQuestion: '' })
    const undo = screen.getByRole('button', { name: 'Undo' })
    const redo = screen.getByRole('button', { name: 'Redo' })
    expect(undo).toBeDisabled()
    expect(redo).toBeDisabled()

    await user.click(
      screen.getByRole('button', { name: /^what do i want next year/i }),
    )
    expect(undo).toBeEnabled()

    await user.click(undo)
    expect(
      screen.getByRole('button', { name: /ask your first question/i }),
    ).toBeInTheDocument()
    expect(redo).toBeEnabled()

    await user.click(redo)
    expect(
      screen.getByRole('button', { name: /^what do i want next year/i }),
    ).toBeInTheDocument()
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

  it('shows controls that are not built yet as disabled', async () => {
    const user = userEvent.setup()
    await plantTree(user)

    expect(screen.getByRole('button', { name: 'Share' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Show map' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Deep' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Universe' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  it('shows a "coming soon" note on the wrapper of each disabled control', async () => {
    const user = userEvent.setup()
    await plantTree(user)

    for (const name of ['Share', 'Show map', 'Deep', 'Templates']) {
      const control = screen.getByRole('button', { name })
      expect(control.parentElement).toHaveAttribute(
        'title',
        expect.stringMatching(/\(coming soon\)$/),
      )
    }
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
      screen.getByRole('link', { name: 'My Life Universe' }),
    ).toHaveAttribute('href', treePath)
  })
  it('asks before deleting a tree, and keeps it when told to', async () => {
    const user = userEvent.setup()
    await plantTree(user)
    await user.click(screen.getByRole('link', { name: 'My Trees' }))

    await user.click(
      screen.getByRole('button', { name: 'Delete My Life Universe' }),
    )
    expect(
      screen.getByRole('group', { name: 'Delete My Life Universe?' }),
    ).toBeInTheDocument()
    // The safe choice has the focus.
    expect(screen.getByRole('button', { name: 'Keep' })).toHaveFocus()

    await user.click(screen.getByRole('button', { name: 'Keep' }))
    expect(
      screen.getByRole('link', { name: 'My Life Universe' }),
    ).toBeInTheDocument()

    // Escape also means "never mind".
    await user.click(
      screen.getByRole('button', { name: 'Delete My Life Universe' }),
    )
    await user.keyboard('{Escape}')
    expect(
      screen.getByRole('link', { name: 'My Life Universe' }),
    ).toBeInTheDocument()
  })

  it('gives the focus back to the trash button when told to keep the tree', async () => {
    const user = userEvent.setup()
    await plantTree(user)
    await user.click(screen.getByRole('link', { name: 'My Trees' }))
    const trashButton = () =>
      screen.getByRole('button', { name: 'Delete My Life Universe' })

    await user.click(trashButton())
    await user.click(screen.getByRole('button', { name: 'Keep' }))
    expect(trashButton()).toHaveFocus()

    await user.click(trashButton())
    await user.keyboard('{Escape}')
    expect(trashButton()).toHaveFocus()
  })

  it('deletes a tree for good, even after a reload', async () => {
    const user = userEvent.setup()
    const storage = createMemoryTreeStorage()
    const router = await renderRoute('/trees/new', storage)
    await user.click(screen.getByRole('button', { name: /create tree/i }))
    await user.click(screen.getByRole('link', { name: 'My Trees' }))

    await user.click(
      screen.getByRole('button', { name: 'Delete My Life Universe' }),
    )
    await user.click(screen.getByRole('button', { name: 'Delete' }))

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
