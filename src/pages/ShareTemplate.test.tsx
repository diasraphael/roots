import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createFakeAuthBackend } from '@/test/fakeAuthBackend'
import { createMemoryTemplateCatalog } from '@/test/memoryTemplateCatalog'
import { createMemoryTreeTable } from '@/test/memoryTreeTable'
import { renderRoute, renderRouteWithAccounts } from '@/test/renderRoute'
import { templateIdFor } from '@/templates/templateCatalog'

const ada = { id: 'ada-id', email: 'ada@example.com' }

beforeEach(() => localStorage.clear())
afterEach(() => localStorage.clear())

/** Plants a tree and opens the sharing dialog from the canvas. */
async function openShareDialog(
  user: ReturnType<typeof userEvent.setup>,
  { signedIn = true, catalog = createMemoryTemplateCatalog() } = {},
) {
  const router = await renderRouteWithAccounts('/trees/new', {
    auth: createFakeAuthBackend(signedIn ? ada : null),
    treeTable: createMemoryTreeTable(),
    templates: catalog,
  })
  await user.click(screen.getByRole('button', { name: /create tree/i }))
  await user.click(
    await screen.findByRole('button', { name: 'Share as template' }),
  )
  return { router, catalog, dialog: await screen.findByRole('dialog') }
}

describe('sharing a tree as a template', () => {
  it('is not offered where there is nowhere to share', async () => {
    const user = userEvent.setup()
    await renderRoute('/trees/new')
    await user.click(screen.getByRole('button', { name: /create tree/i }))

    await screen.findByRole('heading', { name: 'My Life Universe' })
    expect(
      screen.queryByRole('button', { name: 'Share as template' }),
    ).toBeNull()
  })

  it('asks someone who is signed out to sign in', async () => {
    const user = userEvent.setup()
    const { dialog } = await openShareDialog(user, { signedIn: false })

    expect(within(dialog).getByText(/sign in to share/i)).toBeVisible()
    expect(
      within(dialog).getByRole('link', { name: 'Sign in' }),
    ).toHaveAttribute('href', '/sign-in')
    expect(within(dialog).queryByRole('textbox')).toBeNull()
  })

  it('warns that everyone will see it before sharing', async () => {
    const user = userEvent.setup()
    const { dialog } = await openShareDialog(user)

    expect(
      within(dialog).getByRole('heading', { name: 'Share as a template' }),
    ).toBeVisible()
    expect(
      within(dialog).getByText(/everyone will be able to see this tree/i),
    ).toBeVisible()
  })

  it('needs a name to show as the author', async () => {
    const user = userEvent.setup()
    const { dialog, catalog } = await openShareDialog(user)

    await user.click(
      within(dialog).getByRole('button', { name: 'Share with everyone' }),
    )

    expect(within(dialog).getByRole('alert')).toHaveTextContent(
      /name to show as the author/i,
    )
    expect(catalog.shared()).toEqual([])
  })

  it('shares a copy under the name given, and remembers the name', async () => {
    const user = userEvent.setup()
    const { dialog, catalog, router } = await openShareDialog(user)
    const treeId = router.state.location.pathname.split('/').pop()!

    await user.type(
      within(dialog).getByLabelText('Name to show as the author'),
      '  Ada L  ',
    )
    await user.click(
      within(dialog).getByRole('button', { name: 'Share with everyone' }),
    )

    expect(await within(dialog).findByRole('status')).toHaveTextContent(
      /shared/i,
    )
    const [shared] = catalog.shared()
    expect(shared).toMatchObject({
      id: templateIdFor(treeId),
      ownerId: ada.id,
      name: 'My Life Universe',
      authorName: 'Ada L',
    })
    expect(JSON.parse(shared.treeJson).tree.name).toBe('My Life Universe')

    // The name is there the next time.
    await user.click(within(dialog).getByRole('button', { name: 'Done' }))
    await user.click(screen.getByRole('button', { name: 'Share as template' }))
    expect(
      await screen.findByLabelText('Name to show as the author'),
    ).toHaveValue('Ada L')
  })

  it('replaces the template when the same tree is shared again', async () => {
    const user = userEvent.setup()
    const { dialog, catalog } = await openShareDialog(user)
    await user.type(
      within(dialog).getByLabelText('Name to show as the author'),
      'Ada',
    )
    await user.click(
      within(dialog).getByRole('button', { name: 'Share with everyone' }),
    )
    await within(dialog).findByRole('status')
    await user.click(within(dialog).getByRole('button', { name: 'Done' }))

    await user.click(screen.getByRole('button', { name: 'Share as template' }))
    await user.click(
      await screen.findByRole('button', { name: 'Share with everyone' }),
    )

    const secondDialog = await screen.findByRole('dialog')
    expect(await within(secondDialog).findByRole('status')).toBeVisible()
    expect(catalog.shared()).toHaveLength(1)
  })

  it('says so when sharing fails, and shares nothing', async () => {
    const user = userEvent.setup()
    const { dialog, catalog } = await openShareDialog(user)
    await user.type(
      within(dialog).getByLabelText('Name to show as the author'),
      'Ada',
    )

    catalog.setOffline(true)
    await user.click(
      within(dialog).getByRole('button', { name: 'Share with everyone' }),
    )

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      /could not share it/i,
    )
    expect(within(dialog).queryByRole('status')).toBeNull()
    expect(catalog.shared()).toEqual([])
  })

  it('closes without sharing when cancelled', async () => {
    const user = userEvent.setup()
    const { dialog, catalog } = await openShareDialog(user)

    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }))

    expect(screen.queryByRole('dialog')).toBeNull()
    expect(catalog.shared()).toEqual([])
  })
})
