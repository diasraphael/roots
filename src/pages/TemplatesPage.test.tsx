import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { createTree } from '@/models/treeOperations'
import { toSavedTree } from '@/storage/savedTree'
import { createFakeAuthBackend } from '@/test/fakeAuthBackend'
import {
  createMemoryTemplateCatalog,
  makeSharedTemplate,
} from '@/test/memoryTemplateCatalog'
import { createMemoryTreeTable } from '@/test/memoryTreeTable'
import { renderRoute, renderRouteWithAccounts } from '@/test/renderRoute'
import { exportTreeToJson } from '@/models/treeFile'
import { makeBigTree } from '@/test/bigTree'
import { templateIdFor } from '@/templates/templateCatalog'
import { MAX_TEMPLATE_THOUGHTS } from '@/templates/templateLimits'

const ada = { id: 'ada-id', email: 'ada@example.com' }

const careerTemplate = makeSharedTemplate({
  id: templateIdFor('source-1'),
  name: 'Career map',
  authorName: 'Ada',
  ownerId: ada.id,
  updatedAt: '2026-12-02T10:00:00.000Z',
})
const readingTemplate = makeSharedTemplate({
  id: templateIdFor('source-2'),
  name: 'Reading list',
  authorName: 'Grace',
  ownerId: 'grace-id',
  updatedAt: '2026-12-01T10:00:00.000Z',
})

describe('TemplatesPage', () => {
  it('says so when this copy of the site has no templates to show', async () => {
    await renderRoute('/templates')

    expect(screen.getByText('Templates are not available here.')).toBeVisible()
  })

  it('lists what people shared, newest first, for someone who is not signed in', async () => {
    await renderRoute(
      '/templates',
      undefined,
      null,
      createMemoryTemplateCatalog([readingTemplate, careerTemplate]),
    )

    const list = await screen.findByRole('list', { name: 'Shared templates' })
    const rows = Array.from(list.querySelectorAll('button'))
    expect(rows.map((row) => row.textContent)).toEqual([
      'Career mapBy Ada · 1 thought',
      'Reading listBy Grace · 1 thought',
    ])
    // The newest is open, with its tree to look at and nothing to change.
    expect(
      await screen.findByRole('article', { name: 'Career map, preview' }),
    ).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Edit' })).toBeNull()
    expect(screen.queryByRole('button', { name: /remove/i })).toBeNull()
  })

  it('shows the template you choose', async () => {
    const user = userEvent.setup()
    await renderRoute(
      '/templates',
      undefined,
      null,
      createMemoryTemplateCatalog([readingTemplate, careerTemplate]),
    )

    await user.click(
      await screen.findByRole('button', { name: 'Reading list' }),
    )

    expect(
      await screen.findByRole('article', { name: 'Reading list, preview' }),
    ).toBeVisible()
    expect(await screen.findAllByText('What is next?')).not.toHaveLength(0)
  })

  it('does not draw a template too big to preview, but still lets you use it', async () => {
    const huge = makeSharedTemplate({
      id: templateIdFor('huge'),
      name: 'Huge',
      // Says it is small, which cannot be trusted.
      thoughtCount: 3,
      treeJson: exportTreeToJson(makeBigTree(MAX_TEMPLATE_THOUGHTS + 1), 0),
    })
    await renderRoute(
      '/templates',
      undefined,
      null,
      createMemoryTemplateCatalog([huge]),
    )

    expect(await screen.findByText(/too big to preview/i)).toBeVisible()
    expect(screen.queryByText('What is inside')).toBeNull()
    expect(
      screen.getByRole('button', { name: 'Use this template' }),
    ).toBeEnabled()
  })

  it('does not fetch a template again when you come back to it', async () => {
    const user = userEvent.setup()
    const catalog = createMemoryTemplateCatalog([
      readingTemplate,
      careerTemplate,
    ])
    const getTreeJson = vi.spyOn(catalog, 'getTreeJson')
    await renderRoute('/templates', undefined, null, catalog)
    await screen.findByRole('article', { name: 'Career map, preview' })
    await screen.findAllByText('What is next?')

    await user.click(screen.getByRole('button', { name: 'Reading list' }))
    await screen.findAllByText('What is next?')
    await user.click(screen.getByRole('button', { name: 'Career map' }))
    await screen.findAllByText('What is next?')

    expect(getTreeJson.mock.calls.map(([id]) => id)).toEqual([
      careerTemplate.id,
      readingTemplate.id,
    ])
  })

  it('says when nothing has been shared yet', async () => {
    await renderRoute(
      '/templates',
      undefined,
      null,
      createMemoryTemplateCatalog(),
    )

    expect(
      await screen.findByText(/no templates have been shared/i),
    ).toBeVisible()
  })

  it('says when the templates could not be loaded, and tries again', async () => {
    const user = userEvent.setup()
    const catalog = createMemoryTemplateCatalog([careerTemplate])
    catalog.setOffline(true)
    await renderRoute('/templates', undefined, null, catalog)

    expect(await screen.findByRole('alert')).toHaveTextContent(
      /could not load the templates/i,
    )

    catalog.setOffline(false)
    await user.click(screen.getByRole('button', { name: 'Try again' }))

    expect(
      await screen.findByRole('button', { name: 'Career map' }),
    ).toBeVisible()
  })

  it('starts a tree of your own from a template, and leaves the template alone', async () => {
    const user = userEvent.setup()
    const catalog = createMemoryTemplateCatalog([careerTemplate])
    const router = await renderRoute('/templates', undefined, null, catalog)

    const useButton = await screen.findByRole('button', {
      name: 'Use this template',
    })
    await waitFor(() => expect(useButton).toBeEnabled())
    await user.click(useButton)

    // Opens a new tree, not the template itself.
    await waitFor(() =>
      expect(router.state.location.pathname).toMatch(/^\/trees\/[^/]+$/),
    )
    expect(router.state.location.pathname).not.toContain('template-')
    expect(
      await screen.findByRole('heading', { name: 'Career map' }),
    ).toBeVisible()
    expect(catalog.shared()).toHaveLength(1)
  })

  describe('for the person who shared one', () => {
    function renderAsAda(
      catalog = createMemoryTemplateCatalog([careerTemplate, readingTemplate]),
    ) {
      return renderRouteWithAccounts('/templates', {
        auth: createFakeAuthBackend(ada),
        treeTable: createMemoryTreeTable(),
        templates: catalog,
      })
    }

    it('offers to edit and remove their own template, and not that of someone else', async () => {
      const user = userEvent.setup()
      await renderAsAda()

      expect(await screen.findByRole('button', { name: 'Edit' })).toBeVisible()
      expect(
        screen.getByRole('button', { name: 'Remove template' }),
      ).toBeVisible()

      await user.click(screen.getByRole('button', { name: 'Reading list' }))
      await screen.findByRole('article', { name: 'Reading list, preview' })
      expect(screen.queryByRole('button', { name: 'Edit' })).toBeNull()
      expect(
        screen.queryByRole('button', { name: 'Remove template' }),
      ).toBeNull()
    })

    it('edits the tree the template was made from, brought back if it was deleted', async () => {
      const user = userEvent.setup()
      const router = await renderAsAda()

      const edit = await screen.findByRole('button', { name: 'Edit' })
      await waitFor(() => expect(edit).toBeEnabled())
      await user.click(edit)

      await waitFor(() =>
        expect(router.state.location.pathname).toBe('/trees/source-1'),
      )
      expect(
        await screen.findByRole('heading', { name: 'Career map' }),
      ).toBeVisible()
    })

    it('edits the tree as it is now when it still exists', async () => {
      const user = userEvent.setup()
      const table = createMemoryTreeTable()
      await table.upsert(
        ada.id,
        toSavedTree(
          createTree({
            id: 'source-1',
            name: 'Career map, a year later',
            centerLabel: 'Me',
            firstQuestion: '',
            glowColorId: 'gold',
          }),
        ),
      )
      const router = await renderRouteWithAccounts('/templates', {
        auth: createFakeAuthBackend(ada),
        treeTable: table,
        templates: createMemoryTemplateCatalog([careerTemplate]),
      })

      const edit = await screen.findByRole('button', { name: 'Edit' })
      await waitFor(() => expect(edit).toBeEnabled())
      await user.click(edit)

      await waitFor(() =>
        expect(router.state.location.pathname).toBe('/trees/source-1'),
      )
      expect(
        await screen.findByRole('heading', {
          name: 'Career map, a year later',
        }),
      ).toBeVisible()
    })

    it('removes a template for everyone after asking', async () => {
      const user = userEvent.setup()
      const catalog = createMemoryTemplateCatalog([
        careerTemplate,
        readingTemplate,
      ])
      await renderAsAda(catalog)

      await user.click(
        await screen.findByRole('button', { name: 'Remove template' }),
      )
      await user.click(screen.getByRole('button', { name: 'Remove for good' }))

      await waitFor(() =>
        expect(screen.queryByRole('button', { name: 'Career map' })).toBeNull(),
      )
      expect(catalog.shared().map(({ name }) => name)).toEqual(['Reading list'])
      // The other one is open now.
      expect(
        await screen.findByRole('article', { name: 'Reading list, preview' }),
      ).toBeVisible()
    })

    it('forgets a failed removal when you look at another template', async () => {
      const user = userEvent.setup()
      const catalog = createMemoryTemplateCatalog([
        careerTemplate,
        readingTemplate,
      ])
      await renderAsAda(catalog)
      await user.click(
        await screen.findByRole('button', { name: 'Remove template' }),
      )
      catalog.setOffline(true)
      await user.click(screen.getByRole('button', { name: 'Remove for good' }))
      await screen.findByRole('alert')

      await user.click(screen.getByRole('button', { name: 'Reading list' }))

      expect(screen.queryByRole('alert')).toBeNull()
    })

    it('keeps the template when you change your mind', async () => {
      const user = userEvent.setup()
      const catalog = createMemoryTemplateCatalog([careerTemplate])
      await renderAsAda(catalog)

      await user.click(
        await screen.findByRole('button', { name: 'Remove template' }),
      )
      await user.click(screen.getByRole('button', { name: 'Keep' }))

      expect(
        screen.getByRole('button', { name: 'Remove template' }),
      ).toHaveFocus()
      expect(catalog.shared()).toHaveLength(1)
    })

    it('says so when removing fails, and keeps the template', async () => {
      const user = userEvent.setup()
      const catalog = createMemoryTemplateCatalog([careerTemplate])
      await renderAsAda(catalog)
      await user.click(
        await screen.findByRole('button', { name: 'Remove template' }),
      )

      catalog.setOffline(true)
      await user.click(screen.getByRole('button', { name: 'Remove for good' }))

      expect(await screen.findByRole('alert')).toHaveTextContent(
        /could not remove/i,
      )
      expect(catalog.shared()).toHaveLength(1)
    })
  })
})
