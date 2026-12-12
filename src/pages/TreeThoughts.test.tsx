import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { plantTree, type User } from '@/test/plantTree'

/** Adds a branch under the center and types its name, like a person would. */
async function addBranch(user: User, name: string) {
  await user.click(screen.getByRole('button', { name: 'Add branch' }))
  await user.keyboard(`${name}{Enter}`)
}

/** Adds a thought under another one and types its text. */
async function addThoughtUnder(user: User, parentTitle: string, text: string) {
  await user.click(
    screen.getByRole('button', { name: `Add a thought under ${parentTitle}` }),
  )
  await user.keyboard(`${text}{Enter}`)
}

function getThought(title: string) {
  return screen.getByRole('button', { name: title })
}

describe('thoughts on the canvas', () => {
  it('adds a branch and lets you name it straight away', async () => {
    const user = userEvent.setup()
    await plantTree(user)

    await user.click(screen.getByRole('button', { name: 'Add branch' }))

    const textBox = screen.getByRole('textbox', { name: 'Thought text' })
    expect(textBox).toHaveFocus()
    expect(textBox).toHaveValue('New branch')

    await user.keyboard('Career{Enter}')

    expect(getThought('Career')).toBeInTheDocument()
    expect(
      screen.queryByRole('textbox', { name: 'Thought text' }),
    ).not.toBeInTheDocument()
  })

  it('focuses the new thought without letting the browser scroll to it', async () => {
    const user = userEvent.setup()
    await plantTree(user)
    const focus = vi.spyOn(HTMLElement.prototype, 'focus')

    await user.click(screen.getByRole('button', { name: 'Add branch' }))

    // The browser would center a far-away field and make the canvas jump.
    // The editor scrolls only as far as needed by itself.
    expect(focus).toHaveBeenCalledWith({ preventScroll: true })
    focus.mockRestore()
  })

  it('adds as many branches as you like', async () => {
    const user = userEvent.setup()
    await plantTree(user)

    for (let number = 1; number <= 12; number++) {
      await addBranch(user, `Branch ${number}`)
    }

    for (let number = 1; number <= 12; number++) {
      expect(getThought(`Branch ${number}`)).toBeInTheDocument()
    }
  })

  it('adds thoughts under thoughts, at any depth', async () => {
    const user = userEvent.setup()
    await plantTree(user)

    await addBranch(user, 'Career')
    await addThoughtUnder(user, 'Career', 'Why this job?')
    await addThoughtUnder(user, 'Why this job?', 'For the pay')
    await addThoughtUnder(user, 'For the pay', 'Is it enough?')
    await addThoughtUnder(user, 'Why this job?', 'For the people')

    for (const title of [
      'Career',
      'Why this job?',
      'For the pay',
      'Is it enough?',
      'For the people',
    ]) {
      expect(getThought(title)).toBeInTheDocument()
    }
  })

  it('starts a new thought as the kind that usually follows its parent', async () => {
    const user = userEvent.setup()
    await plantTree(user)
    await addBranch(user, 'Career')

    await user.click(
      screen.getByRole('button', { name: 'Add a thought under Career' }),
    )
    expect(screen.getByRole('textbox', { name: 'Thought text' })).toHaveValue(
      'New question',
    )
    await user.keyboard('{Enter}')

    await user.click(
      screen.getByRole('button', {
        name: 'Add a thought under New question',
      }),
    )
    expect(screen.getByRole('textbox', { name: 'Thought text' })).toHaveValue(
      'New answer',
    )
  })

  it('renames a thought when you press Enter', async () => {
    const user = userEvent.setup()
    await plantTree(user)
    await addBranch(user, 'Career')

    await user.click(getThought('Career'))
    await user.keyboard('Work{Enter}')

    expect(getThought('Work')).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Career' }),
    ).not.toBeInTheDocument()
  })

  it('keeps the old text when you press Escape', async () => {
    const user = userEvent.setup()
    await plantTree(user)
    await addBranch(user, 'Career')

    await user.click(getThought('Career'))
    await user.keyboard('Work{Escape}')

    expect(getThought('Career')).toBeInTheDocument()
    expect(
      screen.queryByRole('textbox', { name: 'Thought text' }),
    ).not.toBeInTheDocument()
  })

  it('keeps the old text when you clear it', async () => {
    const user = userEvent.setup()
    await plantTree(user)
    await addBranch(user, 'Career')

    await user.click(getThought('Career'))
    await user.keyboard('{Backspace}{Enter}')

    expect(getThought('Career')).toBeInTheDocument()
  })

  it('saves the text when you click somewhere else', async () => {
    const user = userEvent.setup()
    await plantTree(user)
    await addBranch(user, 'Career')

    await user.click(getThought('Career'))
    await user.keyboard('Work')
    await user.click(screen.getByRole('main'))

    expect(getThought('Work')).toBeInTheDocument()
  })

  it('changes the kind of a thought', async () => {
    const user = userEvent.setup()
    await plantTree(user)
    await addBranch(user, 'Career')

    await user.click(getThought('Career'))
    await user.click(screen.getByRole('combobox', { name: 'Kind of thought' }))
    await user.click(screen.getByRole('option', { name: 'Goal' }))
    await user.click(screen.getByRole('button', { name: 'Done' }))

    expect(getThought('Career')).toHaveAttribute('title', 'Goal: click to edit')
  })

  it('closes only the kind list when Escape is pressed inside it', async () => {
    const user = userEvent.setup()
    await plantTree(user)
    await addBranch(user, 'Career')

    await user.click(getThought('Career'))
    await user.click(screen.getByRole('combobox', { name: 'Kind of thought' }))
    await user.keyboard('{Escape}')

    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    expect(
      screen.getByRole('textbox', { name: 'Thought text' }),
    ).toBeInTheDocument()

    // Pressing it again, with the list closed, closes the panel.
    await user.keyboard('{Escape}')
    expect(
      screen.queryByRole('textbox', { name: 'Thought text' }),
    ).not.toBeInTheDocument()
  })

  it('deletes a thought together with everything under it', async () => {
    const user = userEvent.setup()
    await plantTree(user)
    await addBranch(user, 'Career')
    await addBranch(user, 'Health')
    await addThoughtUnder(user, 'Career', 'Why this job?')

    await user.click(getThought('Career'))
    await user.click(
      screen.getByRole('button', { name: /delete this thought/i }),
    )

    expect(
      screen.queryByRole('button', { name: 'Career' }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Why this job?' }),
    ).not.toBeInTheDocument()
    expect(getThought('Health')).toBeInTheDocument()
  })

  it('hides and shows what is under a thought', async () => {
    const user = userEvent.setup()
    await plantTree(user)
    await addBranch(user, 'Career')
    await addThoughtUnder(user, 'Career', 'Why this job?')
    await addThoughtUnder(user, 'Why this job?', 'For the pay')

    await user.click(
      screen.getByRole('button', { name: 'Hide everything under Career' }),
    )

    expect(
      screen.queryByRole('button', { name: 'Why this job?' }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'For the pay' }),
    ).not.toBeInTheDocument()
    const showButton = screen.getByRole('button', {
      name: 'Show the 2 hidden under Career',
    })
    expect(showButton).toHaveTextContent('2')

    await user.click(showButton)

    expect(getThought('Why this job?')).toBeInTheDocument()
    expect(getThought('For the pay')).toBeInTheDocument()
  })

  it('opens a hidden thought when you add something under it', async () => {
    const user = userEvent.setup()
    await plantTree(user)
    await addBranch(user, 'Career')
    await addThoughtUnder(user, 'Career', 'Why this job?')
    await user.click(
      screen.getByRole('button', { name: 'Hide everything under Career' }),
    )

    await addThoughtUnder(user, 'Career', 'What next?')

    expect(getThought('Why this job?')).toBeInTheDocument()
    expect(getThought('What next?')).toBeInTheDocument()
  })

  it('undoes and redoes adding a thought', async () => {
    const user = userEvent.setup()
    await plantTree(user)
    await addBranch(user, 'Career')

    await user.click(screen.getByRole('button', { name: 'Undo' }))
    // The first undo reverts the rename, the second the adding.
    await user.click(screen.getByRole('button', { name: 'Undo' }))

    expect(
      screen.queryByRole('button', { name: /career|new branch/i }),
    ).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Redo' }))
    expect(getThought('New branch')).toBeInTheDocument()
  })

  it('adds a branch from the plus beside the first question', async () => {
    const user = userEvent.setup()
    await plantTree(user)

    await user.click(
      screen.getByRole('button', {
        name: /^add a thought under who am i, and what is my purpose/i,
      }),
    )

    expect(screen.getByRole('textbox', { name: 'Thought text' })).toHaveValue(
      'New branch',
    )
    await user.keyboard('Career{Enter}')
    expect(getThought('Career')).toBeInTheDocument()
  })

  it('adds a branch straight from Me, next to the first question', async () => {
    const user = userEvent.setup()
    await plantTree(user)
    await addBranch(user, 'From Me')

    // One branch under the question, one straight from Me.
    await user.click(
      screen.getByRole('button', {
        name: /^add a thought under who am i, and what is my purpose/i,
      }),
    )
    await user.keyboard('From the question{Enter}')

    // Hiding what is under the question hides only its own branch.
    await user.click(
      screen.getByRole('button', {
        name: /^hide everything under who am i, and what is my purpose/i,
      }),
    )

    expect(
      screen.queryByRole('button', { name: 'From the question' }),
    ).not.toBeInTheDocument()
    expect(getThought('From Me')).toBeInTheDocument()
  })

  it('adds a branch from the plus beside Me', async () => {
    const user = userEvent.setup()
    await plantTree(user)

    await user.click(
      screen.getByRole('button', { name: 'Add a branch from Me' }),
    )
    expect(screen.getByRole('textbox', { name: 'Thought text' })).toHaveValue(
      'New branch',
    )
    await user.keyboard('Health{Enter}')

    expect(getThought('Health')).toBeInTheDocument()
    // The first question is still there as a separate branch.
    expect(
      screen.getByRole('button', {
        name: /^who am i, and what is my purpose/i,
      }),
    ).toBeInTheDocument()
  })

  it('keeps the branches when the first question is asked afterwards', async () => {
    const user = userEvent.setup()
    await plantTree(user, { firstQuestion: '' })
    await addBranch(user, 'Career')

    await user.click(
      screen.getByRole('button', { name: /ask your first question/i }),
    )
    await user.keyboard('Who am I?{Enter}')

    expect(getThought('Career')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Add a thought under Who am I?' }),
    ).toBeInTheDocument()
  })

  it('shows the first question as the first branch of the center', async () => {
    const user = userEvent.setup()
    await plantTree(user, { firstQuestion: 'Who am I?' })

    // It is a thought on the canvas, so it has the same buttons as the rest.
    expect(
      screen.getByRole('button', { name: 'Who am I?' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Add a thought under Who am I?' }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /ask your first question/i }),
    ).not.toBeInTheDocument()
  })

  it('keeps the old first question when it is cleared', async () => {
    const user = userEvent.setup()
    await plantTree(user, { firstQuestion: 'Who am I?' })

    await user.click(screen.getByRole('button', { name: 'Who am I?' }))
    await user.clear(screen.getByRole('textbox', { name: 'Thought text' }))
    await user.keyboard('{Enter}')

    expect(
      screen.getByRole('button', { name: 'Who am I?' }),
    ).toBeInTheDocument()
  })

  it('does not offer to delete the first question or change its kind', async () => {
    const user = userEvent.setup()
    await plantTree(user, { firstQuestion: 'Who am I?' })

    await user.click(screen.getByRole('button', { name: 'Who am I?' }))

    expect(
      screen.getByRole('textbox', { name: 'Thought text' }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /delete this thought/i }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('combobox', { name: 'Kind of thought' }),
    ).not.toBeInTheDocument()
  })

  it('shows the thoughts of a tree inside the canvas area', async () => {
    const user = userEvent.setup()
    await plantTree(user)
    await addBranch(user, 'Career')

    const canvas = screen.getByRole('main')
    expect(within(canvas).getByRole('button', { name: 'Career' })).toBeVisible()
  })
})
