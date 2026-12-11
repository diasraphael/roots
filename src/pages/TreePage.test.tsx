import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderRoute } from '@/test/renderRoute'

type User = ReturnType<typeof userEvent.setup>

/** Goes through the form like a person would, and lands on the canvas. */
async function plantTree(user: User, options: { firstQuestion?: string } = {}) {
  const router = renderRoute('/trees/new')

  if (options.firstQuestion !== undefined) {
    const questionField = screen.getByLabelText(/first question/i)
    await user.clear(questionField)
    if (options.firstQuestion)
      await user.type(questionField, options.firstQuestion)
  }
  await user.click(screen.getByRole('button', { name: /create tree/i }))

  return router
}

afterEach(() => {
  vi.restoreAllMocks()
  // The download test adds these to `URL`, which jsdom does not provide.
  Reflect.deleteProperty(URL, 'createObjectURL')
  Reflect.deleteProperty(URL, 'revokeObjectURL')
})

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
      screen.getByRole('button', { name: /who am i, and what is my purpose/i }),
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
      screen.getByRole('button', { name: /what am i afraid of/i }),
    )

    expect(
      screen.getByRole('button', { name: /what am i afraid of/i }),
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
      screen.getByRole('button', { name: /what do i want next year/i }),
    )
    expect(undo).toBeEnabled()

    await user.click(undo)
    expect(
      screen.getByRole('button', { name: /ask your first question/i }),
    ).toBeInTheDocument()
    expect(redo).toBeEnabled()

    await user.click(redo)
    expect(
      screen.getByRole('button', { name: /what do i want next year/i }),
    ).toBeInTheDocument()
  })

  it('downloads the tree as a JSON file', async () => {
    const user = userEvent.setup()
    await plantTree(user)

    const createObjectURL = vi.fn(() => 'blob:tree')
    URL.createObjectURL = createObjectURL
    URL.revokeObjectURL = vi.fn()
    const clickedLinks: HTMLAnchorElement[] = []
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      clickedLinks.push(this)
    })

    await user.click(
      screen.getByRole('button', { name: /download tree as json/i }),
    )

    expect(clickedLinks).toHaveLength(1)
    expect(clickedLinks[0].download).toBe('my-life-universe.roots.json')
    expect(createObjectURL).toHaveBeenCalledTimes(1)
  })

  it('shows controls that are not built yet as disabled', async () => {
    const user = userEvent.setup()
    await plantTree(user)

    expect(screen.getByRole('button', { name: 'Share' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Zoom in' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Add branch' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Deep' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Universe' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  it('links the rail to the trees list and the new tree form', async () => {
    const user = userEvent.setup()
    await plantTree(user)

    expect(screen.getByRole('link', { name: 'My Trees' })).toHaveAttribute(
      'href',
      '/trees',
    )
    expect(screen.getByRole('link', { name: 'New Tree' })).toHaveAttribute(
      'href',
      '/trees/new',
    )
  })

  it('explains when the tree is not in memory', () => {
    renderRoute('/trees/missing')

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
  it('says there are no trees yet', () => {
    renderRoute('/trees')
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
})
