import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { exportTreeToJson } from '@/models/treeFile'
import { createTree } from '@/models/treeOperations'
import { renderRoute } from '@/test/renderRoute'

async function renderPage() {
  return renderRoute('/trees/new')
}

/** A downloaded tree file, as the file picker would give it. */
function makeTreeFile() {
  const savedTree = createTree({
    id: 'old',
    name: 'Imported Universe',
    centerLabel: 'Me',
    glowColorId: 'blue',
  })
  return new File([exportTreeToJson(savedTree)], 'tree.json', {
    type: 'application/json',
  })
}

describe('NewTreePage', () => {
  it('renders the form with sensible defaults', async () => {
    await renderPage()
    expect(
      screen.getByRole('heading', { name: /plant a new tree/i }),
    ).toBeInTheDocument()
    expect(screen.getByLabelText(/tree name/i)).toHaveValue('My Life Universe')
    expect(screen.getByLabelText(/center label/i)).toHaveValue('Me')
    // Only branches grow from the center, so there is no question to ask here.
    expect(screen.queryByLabelText(/first question/i)).not.toBeInTheDocument()
    expect(screen.getByRole('radio', { name: /blank tree/i })).toBeChecked()
    expect(screen.getByRole('radio', { name: 'Gold' })).toBeChecked()
  })

  it('takes you to the templates when you start from a template', async () => {
    const user = userEvent.setup()
    const router = await renderPage()

    await user.click(screen.getByRole('radio', { name: /from a template/i }))
    expect(screen.queryByLabelText(/tree name/i)).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Browse templates' }))

    expect(router.state.location.pathname).toBe('/templates')
  })

  it('does not take a tree name too long to be saved', async () => {
    await renderPage()

    expect(screen.getByLabelText(/tree name/i)).toHaveAttribute(
      'maxlength',
      '200',
    )
  })

  it('lets the user choose a glow color', async () => {
    const user = userEvent.setup()
    await renderPage()
    await user.click(screen.getByRole('radio', { name: 'Pink' }))
    expect(screen.getByRole('radio', { name: 'Pink' })).toBeChecked()
    expect(screen.getByRole('radio', { name: 'Gold' })).not.toBeChecked()
  })

  it('shows errors and blocks submit when required fields are empty', async () => {
    const user = userEvent.setup()
    const router = await renderPage()
    await user.clear(screen.getByLabelText(/tree name/i))
    await user.clear(screen.getByLabelText(/center label/i))
    await user.click(screen.getByRole('button', { name: /create tree/i }))
    expect(screen.getByText(/give your tree a name/i)).toBeInTheDocument()
    expect(screen.getByText(/short label for the center/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/tree name/i)).toHaveAttribute(
      'aria-invalid',
      'true',
    )
    expect(router.state.location.pathname).toBe('/trees/new')
  })

  it('creates the tree and opens it on the canvas', async () => {
    const user = userEvent.setup()
    const router = await renderPage()
    await user.click(screen.getByRole('button', { name: /create tree/i }))

    expect(router.state.location.pathname).toMatch(/^\/trees\/.+/)
    expect(router.state.location.pathname).not.toBe('/trees/new')
    expect(
      screen.getByRole('heading', { name: 'My Life Universe' }),
    ).toBeInTheDocument()
  })

  it('closes and cancels back to the landing page', async () => {
    const user = userEvent.setup()
    const router = await renderPage()
    expect(screen.getByRole('link', { name: 'Close' })).toHaveAttribute(
      'href',
      '/',
    )
    await user.click(screen.getByRole('link', { name: 'Cancel' }))
    expect(router.state.location.pathname).toBe('/')
  })
})

describe('NewTreePage import', () => {
  async function chooseImport(user: ReturnType<typeof userEvent.setup>) {
    await user.click(screen.getByRole('radio', { name: /import/i }))
  }

  it('asks for a file instead of the name fields', async () => {
    const user = userEvent.setup()
    await renderPage()
    await chooseImport(user)

    expect(screen.getByLabelText(/tree file/i)).toBeInTheDocument()
    expect(screen.queryByLabelText(/tree name/i)).not.toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: /import tree/i }),
    ).toBeInTheDocument()
  })

  it('shows an error when no file is chosen', async () => {
    const user = userEvent.setup()
    await renderPage()
    await chooseImport(user)
    await user.click(screen.getByRole('button', { name: /import tree/i }))

    expect(screen.getByRole('alert')).toHaveTextContent(
      /choose a roots tree file/i,
    )
  })

  it('shows what is wrong with a bad file', async () => {
    const user = userEvent.setup()
    await renderPage()
    await chooseImport(user)
    await user.upload(
      screen.getByLabelText(/tree file/i),
      new File(['not json'], 'tree.json', { type: 'application/json' }),
    )
    await user.click(screen.getByRole('button', { name: /import tree/i }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      /not valid JSON/i,
    )
  })

  it('opens an imported tree on the canvas', async () => {
    const user = userEvent.setup()
    const router = await renderPage()
    const savedTree = createTree({
      id: 'old',
      name: 'Imported Universe',
      centerLabel: 'Me',
      glowColorId: 'blue',
    })

    await chooseImport(user)
    await user.upload(
      screen.getByLabelText(/tree file/i),
      new File([exportTreeToJson(savedTree)], 'tree.json', {
        type: 'application/json',
      }),
    )
    await user.click(screen.getByRole('button', { name: /import tree/i }))

    expect(
      await screen.findByRole('heading', { name: 'Imported Universe' }),
    ).toBeInTheDocument()
    expect(router.state.location.pathname).toMatch(/^\/trees\/.+/)
  })

  it('forgets the chosen file when you switch to another start option', async () => {
    const user = userEvent.setup()
    const router = await renderPage()
    await chooseImport(user)
    await user.upload(screen.getByLabelText(/tree file/i), makeTreeFile())

    await user.click(screen.getByRole('radio', { name: /blank tree/i }))
    await chooseImport(user)
    await user.click(screen.getByRole('button', { name: /import tree/i }))

    expect(screen.getByRole('alert')).toHaveTextContent(
      /choose a roots tree file/i,
    )
    expect(router.state.location.pathname).toBe('/trees/new')
  })

  it('creates only one tree when the button is clicked twice', async () => {
    const user = userEvent.setup()
    const router = await renderPage()
    await chooseImport(user)
    await user.upload(screen.getByLabelText(/tree file/i), makeTreeFile())

    await user.dblClick(screen.getByRole('button', { name: /import tree/i }))
    await screen.findByRole('heading', { name: 'Imported Universe' })
    await router.navigate('/trees')

    expect(
      await screen.findAllByRole('button', { name: 'Imported Universe' }),
    ).toHaveLength(1)
  })

  it('shows an error when the file cannot be read', async () => {
    const user = userEvent.setup()
    const router = await renderPage()
    await chooseImport(user)
    const unreadableFile = makeTreeFile()
    Object.defineProperty(unreadableFile, 'text', {
      value: () => Promise.reject(new Error('read failed')),
    })
    await user.upload(screen.getByLabelText(/tree file/i), unreadableFile)
    await user.click(screen.getByRole('button', { name: /import tree/i }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      /could not read that file/i,
    )
    expect(router.state.location.pathname).toBe('/trees/new')
    expect(screen.getByRole('button', { name: /import tree/i })).toBeEnabled()
  })
})
