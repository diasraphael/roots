import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import AuthProvider from '@/auth/AuthProvider'
import { makeBigTree } from '@/test/bigTree'
import { createFakeAuthBackend } from '@/test/fakeAuthBackend'
import { createMemoryTemplateCatalog } from '@/test/memoryTemplateCatalog'
import {
  ShareRefusedError,
  type TemplateCatalog,
} from '@/templates/templateCatalog'
import { MAX_TEMPLATE_THOUGHTS } from '@/templates/templateLimits'
import ShareTemplateDialog from './ShareTemplateDialog'

const ada = { id: 'ada-id', email: 'ada@example.com' }

beforeEach(() => localStorage.clear())

async function renderDialog(
  thoughtCount: number,
  catalog: TemplateCatalog = createMemoryTemplateCatalog(),
) {
  await act(async () => {
    render(
      <AuthProvider backend={createFakeAuthBackend(ada)}>
        <MemoryRouter>
          <ShareTemplateDialog
            tree={makeBigTree(thoughtCount)}
            catalog={catalog}
            onClose={() => {}}
          />
        </MemoryRouter>
      </AuthProvider>,
    )
  })
}

async function fillInAndShare(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText('Name to show as the author'), 'Ada')
  await user.click(screen.getByRole('button', { name: 'Share with everyone' }))
}

describe('ShareTemplateDialog', () => {
  it('does not let a tree with too many thoughts be shared', async () => {
    await renderDialog(MAX_TEMPLATE_THOUGHTS + 1)

    expect(screen.getByText(/too many to share/i)).toBeVisible()
    expect(
      screen.queryByRole('button', { name: 'Share with everyone' }),
    ).toBeNull()
  })

  it('lets a tree with as many thoughts as are allowed be shared', async () => {
    await renderDialog(MAX_TEMPLATE_THOUGHTS)

    expect(
      screen.getByRole('button', { name: 'Share with everyone' }),
    ).toBeVisible()
  })

  it('tells the person why when the database turns a share down', async () => {
    const user = userEvent.setup()
    const catalog = createMemoryTemplateCatalog()
    vi.spyOn(catalog, 'publish').mockRejectedValue(
      new ShareRefusedError(
        'You can share up to 20 templates. Remove one first.',
      ),
    )
    await renderDialog(3, catalog)

    await fillInAndShare(user)

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'You can share up to 20 templates. Remove one first.',
    )
  })

  it('does not blame the name when the connection fails', async () => {
    const user = userEvent.setup()
    const catalog = createMemoryTemplateCatalog()
    catalog.setOffline(true)
    await renderDialog(3, catalog)

    await fillInAndShare(user)

    expect(await screen.findByRole('alert')).toHaveTextContent(
      /could not share it/i,
    )
    expect(
      screen.getByLabelText('Name to show as the author'),
    ).not.toHaveAttribute('aria-invalid')
  })
})
