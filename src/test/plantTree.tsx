import { screen } from '@testing-library/react'
import type userEvent from '@testing-library/user-event'
import { renderRoute } from '@/test/renderRoute'

export type User = ReturnType<typeof userEvent.setup>

/** Goes through the form like a person would, and lands on the canvas. */
export async function plantTree(
  user: User,
  options: { firstQuestion?: string } = {},
) {
  const router = await renderRoute('/trees/new')

  if (options.firstQuestion !== undefined) {
    const questionField = screen.getByLabelText(/first question/i)
    await user.clear(questionField)
    if (options.firstQuestion)
      await user.type(questionField, options.firstQuestion)
  }
  await user.click(screen.getByRole('button', { name: /create tree/i }))

  return router
}
