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

    expect(getThought('Career')).toHaveTextContent('Goal')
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
  })

  it('only ever grows branches from Me', async () => {
    const user = userEvent.setup()
    await plantTree(user)
    await addBranch(user, 'Career')
    await addBranch(user, 'Health')

    for (const title of ['Career', 'Health']) {
      expect(getThought(title)).toHaveTextContent('Branch')
    }
    // Nothing else sits between Me and the branches.
    expect(
      screen.queryByRole('button', { name: /^who am i/i }),
    ).not.toBeInTheDocument()
  })

  it('hides only the thoughts under a branch, not the other branches', async () => {
    const user = userEvent.setup()
    await plantTree(user)
    await addBranch(user, 'Career')
    await addBranch(user, 'Health')
    await addThoughtUnder(user, 'Career', 'Pay')

    await user.click(
      screen.getByRole('button', { name: 'Hide everything under Career' }),
    )

    expect(
      screen.queryByRole('button', { name: 'Pay' }),
    ).not.toBeInTheDocument()
    expect(getThought('Health')).toBeInTheDocument()
  })

  it('shows the thoughts of a tree inside the canvas area', async () => {
    const user = userEvent.setup()
    await plantTree(user)
    await addBranch(user, 'Career')

    const canvas = screen.getByRole('main')
    expect(within(canvas).getByRole('button', { name: 'Career' })).toBeVisible()
  })
})

/** The names of the tags in the open editor, in order. */
function getTagNames() {
  return screen
    .getAllByRole('button', { name: /^Note for the tag / })
    .map((button) => button.getAttribute('aria-label')!.slice(17))
}

describe('tags on thoughts', () => {
  async function openEditor(user: User, title: string) {
    await user.click(getThought(title))
    return screen.getByRole('textbox', { name: 'Add a tag' })
  }

  it('adds several tags, each with Enter, and shows them on the card', async () => {
    const user = userEvent.setup()
    await plantTree(user)
    await addBranch(user, 'Career')

    const tagBox = await openEditor(user, 'Career')
    await user.type(tagBox, 'work{Enter}money{Enter}')

    expect(getTagNames()).toEqual(['work', 'money'])
    // Enter added a tag, it did not close the panel.
    expect(tagBox).toHaveValue('')
    expect(tagBox).toHaveFocus()

    await user.click(screen.getByRole('button', { name: 'Done' }))

    const card = getThought('Career')
    expect(card).toHaveTextContent('work')
    expect(card).toHaveTextContent('money')
  })

  it('adds a tag with a comma, and keeps one that was typed but not added', async () => {
    const user = userEvent.setup()
    await plantTree(user)
    await addBranch(user, 'Career')

    const tagBox = await openEditor(user, 'Career')
    await user.type(tagBox, 'work,future')
    await user.click(screen.getByRole('button', { name: 'Done' }))

    const card = getThought('Career')
    expect(card).toHaveTextContent('work')
    expect(card).toHaveTextContent('future')
  })

  it('does not add the same tag twice', async () => {
    const user = userEvent.setup()
    await plantTree(user)
    await addBranch(user, 'Career')

    const tagBox = await openEditor(user, 'Career')
    await user.type(tagBox, 'work{Enter}Work{Enter}')

    expect(
      within(screen.getByRole('list', { name: 'Tags' })).getAllByRole(
        'listitem',
      ),
    ).toHaveLength(1)
  })

  it('removes a tag', async () => {
    const user = userEvent.setup()
    await plantTree(user)
    await addBranch(user, 'Career')

    const tagBox = await openEditor(user, 'Career')
    await user.type(tagBox, 'work{Enter}money{Enter}')
    await user.click(
      screen.getByRole('button', { name: 'Remove the tag work' }),
    )

    expect(getTagNames()).toEqual(['money'])
  })

  it('counts the tags that do not fit on the card', async () => {
    const user = userEvent.setup()
    await plantTree(user)
    await addBranch(user, 'Career')

    const tagBox = await openEditor(user, 'Career')
    await user.type(tagBox, 'a{Enter}b{Enter}c{Enter}d{Enter}e{Enter}')
    await user.click(screen.getByRole('button', { name: 'Done' }))

    expect(getThought('Career')).toHaveTextContent('+2')
  })

  it('adds a note to a tag, and keeps it when the panel closes', async () => {
    const user = userEvent.setup()
    await plantTree(user)
    await addBranch(user, 'Career')

    const tagBox = await openEditor(user, 'Career')
    await user.type(tagBox, 'work{Enter}money{Enter}')
    await user.click(
      screen.getByRole('button', { name: 'Note for the tag work' }),
    )
    await user.type(
      screen.getByRole('textbox', { name: 'Note for the tag work' }),
      'My day job',
    )
    await user.click(screen.getByRole('button', { name: 'Done' }))

    expect(getThought('Career')).toHaveAccessibleDescription(
      'Tags: work (My day job); money',
    )
    // Opening the editor again shows the note.
    await user.click(getThought('Career'))
    await user.click(
      screen.getByRole('button', { name: 'Note for the tag work' }),
    )
    expect(
      screen.getByRole('textbox', { name: 'Note for the tag work' }),
    ).toHaveValue('My day job')
  })

  it('shows the note in a popover while its tag is hovered', async () => {
    const user = userEvent.setup()
    await plantTree(user)
    await addBranch(user, 'Career')
    const tagBox = await openEditor(user, 'Career')
    await user.type(tagBox, 'work{Enter}')
    await user.click(
      screen.getByRole('button', { name: 'Note for the tag work' }),
    )
    await user.type(
      screen.getByRole('textbox', { name: 'Note for the tag work' }),
      'My day job',
    )
    await user.click(screen.getByRole('button', { name: 'Done' }))

    // The test browser has no popovers, so they are stood in for.
    const showPopover = vi.fn()
    HTMLElement.prototype.showPopover = showPopover
    try {
      await user.hover(getThought('Career'))
      expect(showPopover).toHaveBeenCalled()
      expect(screen.getByRole('tooltip', { hidden: true })).toHaveTextContent(
        'My day job',
      )
    } finally {
      // @ts-expect-error The test browser does not have it to begin with.
      delete HTMLElement.prototype.showPopover
    }
  })

  it('has one popover for a card, with no browser tooltip next to it', async () => {
    const user = userEvent.setup()
    await plantTree(user)
    await addBranch(user, 'Career')
    const tagBox = await openEditor(user, 'Career')
    await user.type(tagBox, 'work{Enter}')
    await user.click(
      screen.getByRole('button', { name: 'Note for the tag work' }),
    )
    await user.type(
      screen.getByRole('textbox', { name: 'Note for the tag work' }),
      'My day job',
    )
    await user.click(screen.getByRole('button', { name: 'Done' }))

    const card = getThought('Career')
    expect(card).not.toHaveAttribute('title')
    expect(card.querySelector('[title]')).toBeNull()

    // The kind, how to edit, and the tag with its note are all in one popover.
    const popover = card.parentElement!.querySelector('[role="tooltip"]')!
    expect(popover).toHaveTextContent('Branch')
    expect(popover).toHaveTextContent('Click to edit')
    expect(popover).toHaveTextContent('work')
    expect(popover).toHaveTextContent('My day job')
    expect(
      card.closest('div')!.querySelectorAll('[role="tooltip"]'),
    ).toHaveLength(1)
  })

  it('removes a note by emptying it', async () => {
    const user = userEvent.setup()
    await plantTree(user)
    await addBranch(user, 'Career')
    const tagBox = await openEditor(user, 'Career')
    await user.type(tagBox, 'work{Enter}')
    await user.click(
      screen.getByRole('button', { name: 'Note for the tag work' }),
    )
    const note = screen.getByRole('textbox', { name: 'Note for the tag work' })
    await user.type(note, 'My day job')
    await user.clear(note)
    await user.click(screen.getByRole('button', { name: 'Done' }))

    expect(getThought('Career')).toHaveAccessibleDescription('Tags: work')
  })

  it('undoes adding a tag', async () => {
    const user = userEvent.setup()
    await plantTree(user)
    await addBranch(user, 'Career')

    const tagBox = await openEditor(user, 'Career')
    await user.type(tagBox, 'work{Enter}')
    await user.click(screen.getByRole('button', { name: 'Done' }))
    await user.click(screen.getByRole('button', { name: 'Undo' }))

    expect(getThought('Career')).not.toHaveTextContent('work')
  })
})
