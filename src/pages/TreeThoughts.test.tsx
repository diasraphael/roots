import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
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

/** The kind of a thought, which the card only says in its popover. */
function getKindOf(title: string) {
  return getThought(title).parentElement!.querySelector('[role="tooltip"]')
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
    await user.click(
      within(screen.getByRole('group', { name: 'Kind of thought' })).getByRole(
        'button',
        { name: 'Goal' },
      ),
    )
    await user.click(screen.getByRole('button', { name: 'Close' }))

    expect(getKindOf('Career')).toHaveTextContent('Goal')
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
      expect(getKindOf(title)).toHaveTextContent('Branch')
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

/** The names of the tags in the open panel, in order. */
function getTagNames() {
  return within(screen.getByRole('list', { name: 'Tags' }))
    .getAllByRole('listitem')
    .map((tag) => tag.querySelector('h4')!.textContent)
}

/** The tag card with this name. */
function getTagCard(name: string) {
  const card = within(screen.getByRole('list', { name: 'Tags' }))
    .getAllByRole('listitem')
    .find((item) => item.querySelector('h4')!.textContent === name)
  if (!card) throw new Error(`No tag card named ${name}`)
  return card
}

describe('tags on thoughts', () => {
  /** Pastes the text, since typing letters that join is not done right in tests. */
  async function pasteInto(user: User, box: HTMLElement, text: string) {
    await user.click(box)
    await user.paste(text)
  }

  async function openEditor(user: User, title: string) {
    await user.click(getThought(title))
    return screen.getByRole('textbox', { name: 'Tag name' })
  }

  async function addTag(user: User, name: string, note = '') {
    await user.type(screen.getByRole('textbox', { name: 'Tag name' }), name)
    if (note !== '') {
      await user.type(
        screen.getByRole('textbox', { name: 'Note for the new tag' }),
        note,
      )
    }
    await user.click(screen.getByRole('button', { name: 'Add tag' }))
  }

  it('adds a tag with a note, and shows it as a card with the name above the note', async () => {
    const user = userEvent.setup()
    await plantTree(user)
    await addBranch(user, 'Career')

    await openEditor(user, 'Career')
    await addTag(user, 'Isaiah 43:2', 'When thou passest through the waters')

    const card = getTagCard('Isaiah 43:2')
    expect(card).toHaveTextContent('When thou passest through the waters')
    // The boxes are ready for the next tag.
    expect(screen.getByRole('textbox', { name: 'Tag name' })).toHaveValue('')
    expect(
      screen.getByRole('textbox', { name: 'Note for the new tag' }),
    ).toHaveValue('')
    expect(screen.getByRole('textbox', { name: 'Tag name' })).toHaveFocus()
  })

  it('adds a tag without a note, with Enter', async () => {
    const user = userEvent.setup()
    await plantTree(user)
    await addBranch(user, 'Career')

    const tagBox = await openEditor(user, 'Career')
    await user.type(tagBox, 'work{Enter}money{Enter}')

    expect(getTagNames()).toEqual(['work', 'money'])
    // Enter added a tag, it did not close the panel.
    expect(tagBox).toHaveValue('')
    expect(tagBox).toHaveFocus()

    await user.click(screen.getByRole('button', { name: 'Close' }))

    // The card does not show them. They are in the panel when it is reopened.
    expect(getThought('Career')).not.toHaveTextContent('work')
    await user.click(getThought('Career'))
    expect(getTagNames()).toEqual(['work', 'money'])
  })

  it('does not add a tag until it has a name', async () => {
    const user = userEvent.setup()
    await plantTree(user)
    await addBranch(user, 'Career')
    await openEditor(user, 'Career')

    expect(screen.getByRole('button', { name: 'Add tag' })).toBeDisabled()
    await user.type(
      screen.getByRole('textbox', { name: 'Note for the new tag' }),
      'A note only',
    )
    expect(screen.getByRole('button', { name: 'Add tag' })).toBeDisabled()
  })

  it('keeps a tag that was typed but not added when the panel closes', async () => {
    const user = userEvent.setup()
    await plantTree(user)
    await addBranch(user, 'Career')

    const tagBox = await openEditor(user, 'Career')
    await user.type(tagBox, 'work')
    await user.type(
      screen.getByRole('textbox', { name: 'Note for the new tag' }),
      'My day job',
    )
    await user.click(screen.getByRole('button', { name: 'Close' }))

    await user.click(getThought('Career'))
    expect(getTagNames()).toEqual(['work'])
    expect(getTagCard('work')).toHaveTextContent('My day job')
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

  it('grows a new tag in, and shrinks it away when it is removed', async () => {
    allowMotion(true)
    const user = userEvent.setup()
    await plantTree(user)
    await addBranch(user, 'Career')
    await screen.findByRole('button', { name: 'Career' })

    const tagBox = await openEditor(user, 'Career')
    await user.type(tagBox, 'work{Enter}')

    const card = screen.getByRole('list', { name: 'Tags' }).children[0]
    expect(card).toHaveClass('pop-in')

    await user.click(
      screen.getByRole('button', { name: 'Remove the tag work' }),
    )
    expect(card).toHaveClass('shrink-out')
    await waitFor(() =>
      expect(
        screen.queryByRole('list', { name: 'Tags' }),
      ).not.toBeInTheDocument(),
    )
  })

  it('grows a tag in again when its name is added again', async () => {
    allowMotion(true)
    const user = userEvent.setup()
    await plantTree(user)
    await addBranch(user, 'Career')
    await screen.findByRole('button', { name: 'Career' })

    const tagBox = await openEditor(user, 'Career')
    await user.type(tagBox, 'work{Enter}')
    await user.click(
      screen.getByRole('button', { name: 'Remove the tag work' }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('list', { name: 'Tags' }),
      ).not.toBeInTheDocument(),
    )
    await user.type(
      screen.getByRole('textbox', { name: 'Tag name' }),
      'work{Enter}',
    )

    expect(screen.getByRole('list', { name: 'Tags' }).children[0]).toHaveClass(
      'pop-in',
    )
  })

  it('adds a note to a tag later, and keeps it when the panel closes', async () => {
    const user = userEvent.setup()
    await plantTree(user)
    await addBranch(user, 'Career')

    const tagBox = await openEditor(user, 'Career')
    await user.type(tagBox, 'work{Enter}money{Enter}')
    await user.click(
      within(getTagCard('work')).getByRole('button', { name: 'Add a note' }),
    )
    await user.type(
      screen.getByRole('textbox', { name: 'Note for the tag work' }),
      'My day job',
    )
    await user.click(screen.getByRole('button', { name: 'Close' }))

    // Opening the panel again shows the note on the card.
    await user.click(getThought('Career'))
    expect(getTagCard('work')).toHaveTextContent('My day job')
  })

  it('edits the note of a tag from its card', async () => {
    const user = userEvent.setup()
    await plantTree(user)
    await addBranch(user, 'Career')
    await openEditor(user, 'Career')
    await addTag(user, 'work', 'My day job')

    await user.click(screen.getByRole('button', { name: 'Edit the tag work' }))
    const note = screen.getByRole('textbox', { name: 'Note for the tag work' })
    expect(note).toHaveValue('My day job')
    await user.clear(note)
    await user.type(note, 'Where I spend my days')
    // Leaving the box keeps the note, and the card shows it as text again.
    await user.click(screen.getByRole('textbox', { name: 'Tag name' }))

    expect(
      screen.queryByRole('textbox', { name: 'Note for the tag work' }),
    ).not.toBeInTheDocument()
    expect(getTagCard('work')).toHaveTextContent('Where I spend my days')
  })

  it('adds the Tamil version with the tag, and shows it on the Tamil tab', async () => {
    const user = userEvent.setup()
    await plantTree(user)
    await addBranch(user, 'Career')
    await openEditor(user, 'Career')

    await user.type(
      screen.getByRole('textbox', { name: 'Tag name' }),
      'Ecclesiastes 12:3',
    )
    await user.type(
      screen.getByRole('textbox', { name: 'Note for the new tag' }),
      'Fear God and keep his commandments',
    )
    await user.click(
      screen.getByRole('button', { name: 'Add Tamil version of the tag' }),
    )
    await pasteInto(
      user,
      screen.getByRole('textbox', { name: 'Tag name in Tamil' }),
      'பிரசங்கி 12:3',
    )
    await pasteInto(
      user,
      screen.getByRole('textbox', { name: 'Note for the new tag in Tamil' }),
      'தேவனுக்குப் பயந்து',
    )
    await user.click(screen.getByRole('button', { name: 'Add tag' }))

    // The form is back on English, ready for the next tag.
    expect(screen.getByRole('textbox', { name: 'Tag name' })).toHaveFocus()

    // The card opens on English, and the Tamil tab shows the Tamil version.
    const card = getTagCard('Ecclesiastes 12:3')
    expect(card).toHaveTextContent('Fear God and keep his commandments')
    await user.click(within(card).getByRole('tab', { name: 'Tamil' }))
    expect(card.querySelector('h4')).toHaveTextContent('பிரசங்கி 12:3')
    expect(card).toHaveTextContent('தேவனுக்குப் பயந்து')
    expect(card).not.toHaveTextContent('Fear God')
    await user.click(within(card).getByRole('tab', { name: 'English' }))
    expect(card.querySelector('h4')).toHaveTextContent('Ecclesiastes 12:3')
  })

  it('adds the Tamil version of a tag later, from its card', async () => {
    const user = userEvent.setup()
    await plantTree(user)
    await addBranch(user, 'Career')
    await openEditor(user, 'Career')
    await addTag(user, 'work', 'Day job')

    const card = getTagCard('work')
    // A tag with no Tamil has no tabs. They come while editing.
    expect(within(card).queryByRole('tab')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Edit the tag work' }))
    await user.click(within(card).getByRole('tab', { name: 'Tamil' }))
    await pasteInto(
      user,
      screen.getByRole('textbox', { name: 'Tamil name for the tag work' }),
      'வேலை',
    )
    // Moving to the note keeps the card open for editing.
    await pasteInto(
      user,
      screen.getByRole('textbox', { name: 'Tamil note for the tag work' }),
      'அன்றாட வேலை',
    )
    await user.click(screen.getByRole('textbox', { name: 'Tag name' }))

    expect(card.querySelector('h4')).toHaveTextContent('வேலை')
    expect(card).toHaveTextContent('அன்றாட வேலை')

    // It is kept when the panel is closed and opened again.
    await user.click(screen.getByRole('button', { name: 'Close' }))
    await user.click(getThought('Career'))
    const reopened = getTagCard('work')
    await user.click(within(reopened).getByRole('tab', { name: 'Tamil' }))
    expect(reopened).toHaveTextContent('அன்றாட வேலை')
  })

  it('needs the English name before a tag can be added', async () => {
    const user = userEvent.setup()
    await plantTree(user)
    await addBranch(user, 'Career')
    await openEditor(user, 'Career')

    await user.click(
      screen.getByRole('button', { name: 'Add Tamil version of the tag' }),
    )
    await pasteInto(
      user,
      screen.getByRole('textbox', { name: 'Tag name in Tamil' }),
      'வேலை',
    )

    expect(screen.getByRole('button', { name: 'Add tag' })).toBeDisabled()
    expect(screen.getByText('A tag also needs its English name.')).toBeVisible()
  })

  it('keeps tags off the card, and off its hover popover too', async () => {
    const user = userEvent.setup()
    await plantTree(user)
    await addBranch(user, 'Career')
    await openEditor(user, 'Career')
    await addTag(user, 'work', 'My day job')
    await user.click(screen.getByRole('button', { name: 'Close' }))

    const card = getThought('Career')
    expect(card).not.toHaveTextContent('Branch')
    expect(card).not.toHaveTextContent('work')
    expect(card).not.toHaveAccessibleDescription()
    expect(card).not.toHaveAttribute('title')

    // One popover, with the kind and how to edit, and nothing of the tags.
    const popovers = card.parentElement!.querySelectorAll('[role="tooltip"]')
    expect(popovers).toHaveLength(1)
    expect(popovers[0]).toHaveTextContent('Branch')
    expect(popovers[0]).toHaveTextContent('Click to edit')
    expect(popovers[0]).not.toHaveTextContent('work')
    expect(popovers[0]).not.toHaveTextContent('My day job')
  })

  it('removes a note by emptying it', async () => {
    const user = userEvent.setup()
    await plantTree(user)
    await addBranch(user, 'Career')
    await openEditor(user, 'Career')
    await addTag(user, 'work', 'My day job')
    await user.click(screen.getByRole('button', { name: 'Edit the tag work' }))
    await user.clear(
      screen.getByRole('textbox', { name: 'Note for the tag work' }),
    )
    await user.click(screen.getByRole('button', { name: 'Close' }))

    await user.click(getThought('Career'))
    expect(getTagCard('work')).not.toHaveTextContent('My day job')
    expect(
      within(getTagCard('work')).getByRole('button', { name: 'Add a note' }),
    ).toBeVisible()
  })

  it('undoes adding a tag', async () => {
    const user = userEvent.setup()
    await plantTree(user)
    await addBranch(user, 'Career')

    const tagBox = await openEditor(user, 'Career')
    await user.type(tagBox, 'work{Enter}')
    await user.click(screen.getByRole('button', { name: 'Close' }))
    await user.click(screen.getByRole('button', { name: 'Undo' }))

    await user.click(getThought('Career'))
    expect(screen.queryByRole('list', { name: 'Tags' })).toBeNull()
  })
})

describe('the Tamil version of a thought', () => {
  /** Pastes the text, since typing letters that join is not done right in tests. */
  async function pasteInto(user: User, box: HTMLElement, text: string) {
    await user.click(box)
    await user.paste(text)
  }

  it('has no tabs until a Tamil version is asked for', async () => {
    const user = userEvent.setup()
    await plantTree(user)
    await addBranch(user, 'Career')
    await user.click(getThought('Career'))

    expect(screen.queryByRole('tab')).not.toBeInTheDocument()
    await user.click(
      screen.getByRole('button', { name: 'Add Tamil version of the thought' }),
    )

    expect(screen.getByRole('tab', { name: 'Tamil' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
    expect(
      screen.getByRole('textbox', { name: 'Thought text in Tamil' }),
    ).toHaveFocus()
    expect(
      screen.queryByRole('button', {
        name: 'Add Tamil version of the thought',
      }),
    ).not.toBeInTheDocument()
  })

  it('keeps the title and description in both languages, and shows each by its tab', async () => {
    const user = userEvent.setup()
    await plantTree(user)
    await addBranch(user, 'Career')
    await user.click(getThought('Career'))
    await user.click(
      screen.getByRole('button', { name: 'Add Tamil version of the thought' }),
    )
    await pasteInto(
      user,
      screen.getByRole('textbox', { name: 'Thought text in Tamil' }),
      'தொழில்',
    )
    await pasteInto(
      user,
      screen.getByRole('textbox', { name: 'Description in Tamil' }),
      'என் வேலை',
    )

    // English is still in its own tab.
    await user.click(screen.getByRole('tab', { name: 'English' }))
    expect(screen.getByRole('textbox', { name: 'Thought text' })).toHaveValue(
      'Career',
    )
    expect(
      screen.queryByRole('textbox', { name: 'Thought text in Tamil' }),
    ).not.toBeInTheDocument()

    // Closing keeps the Tamil, and it is there when the panel is opened again.
    await user.click(screen.getByRole('button', { name: 'Close' }))
    await user.click(getThought('Career'))
    await user.click(screen.getByRole('tab', { name: 'Tamil' }))
    expect(
      screen.getByRole('textbox', { name: 'Thought text in Tamil' }),
    ).toHaveValue('தொழில்')
    expect(
      screen.getByRole('textbox', { name: 'Description in Tamil' }),
    ).toHaveValue('என் வேலை')
  })

  it('shows the thoughts on the canvas in the language chosen', async () => {
    const user = userEvent.setup()
    await plantTree(user)
    await addBranch(user, 'Career')
    await addBranch(user, 'Health')
    // No Tamil yet, so there is nothing to choose.
    expect(
      screen.queryByRole('group', { name: 'Language of the thoughts' }),
    ).not.toBeInTheDocument()

    await user.click(getThought('Career'))
    await user.click(
      screen.getByRole('button', { name: 'Add Tamil version of the thought' }),
    )
    await pasteInto(
      user,
      screen.getByRole('textbox', { name: 'Thought text in Tamil' }),
      'தொழில்',
    )
    await user.click(screen.getByRole('button', { name: 'Close' }))

    const choice = screen.getByRole('group', {
      name: 'Language of the thoughts',
    })
    expect(
      within(choice).getByRole('button', { name: 'English' }),
    ).toHaveAttribute('aria-pressed', 'true')
    await user.click(within(choice).getByRole('button', { name: 'Tamil' }))

    // The thought with Tamil shows it. The one without stays English.
    expect(getThought('தொழில்')).toBeVisible()
    expect(
      screen.queryByRole('button', { name: 'Career' }),
    ).not.toBeInTheDocument()
    expect(getThought('Health')).toBeVisible()

    // The editor opens on Tamil too.
    await user.click(getThought('தொழில்'))
    expect(screen.getByRole('tab', { name: 'Tamil' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
    await user.click(screen.getByRole('button', { name: 'Close' }))

    await user.click(within(choice).getByRole('button', { name: 'English' }))
    expect(getThought('Career')).toBeVisible()
  })

  it('keeps the language when the view changes', async () => {
    const user = userEvent.setup()
    await plantTree(user)
    await addBranch(user, 'Career')
    await user.click(getThought('Career'))
    await user.click(
      screen.getByRole('button', { name: 'Add Tamil version of the thought' }),
    )
    await pasteInto(
      user,
      screen.getByRole('textbox', { name: 'Thought text in Tamil' }),
      'தொழில்',
    )
    await user.click(screen.getByRole('button', { name: 'Close' }))
    await user.click(screen.getByRole('button', { name: 'Tamil' }))

    await user.click(screen.getByRole('button', { name: 'Deep' }))

    expect(screen.getByRole('button', { name: 'Tamil' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(getThought('தொழில்')).toBeVisible()
  })

  it('leaves the card in English', async () => {
    const user = userEvent.setup()
    await plantTree(user)
    await addBranch(user, 'Career')
    await user.click(getThought('Career'))
    await user.click(
      screen.getByRole('button', { name: 'Add Tamil version of the thought' }),
    )
    await pasteInto(
      user,
      screen.getByRole('textbox', { name: 'Thought text in Tamil' }),
      'தொழில்',
    )
    await user.click(screen.getByRole('button', { name: 'Close' }))

    expect(getThought('Career')).toBeVisible()
    expect(getThought('Career')).not.toHaveTextContent('தொழில்')
  })

  it('undoes adding a Tamil version', async () => {
    const user = userEvent.setup()
    await plantTree(user)
    await addBranch(user, 'Career')
    await user.click(getThought('Career'))
    await user.click(
      screen.getByRole('button', { name: 'Add Tamil version of the thought' }),
    )
    await pasteInto(
      user,
      screen.getByRole('textbox', { name: 'Thought text in Tamil' }),
      'தொழில்',
    )
    await user.click(screen.getByRole('button', { name: 'Close' }))
    await user.click(screen.getByRole('button', { name: 'Undo' }))

    await user.click(getThought('Career'))
    expect(screen.queryByRole('tab')).not.toBeInTheDocument()
  })
})

afterEach(() => vi.unstubAllGlobals())

/** Says whether the person has asked for less motion. Tests default to none. */
function allowMotion(isAllowed: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query.includes('reduce') ? !isAllowed : false,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }))
}

describe('closing the edit panel', () => {
  it('fades out, and cannot be used while it does', async () => {
    allowMotion(true)
    const user = userEvent.setup()
    await plantTree(user)
    await addBranch(user, 'Career')
    // Naming a thought closes its panel, which takes a moment to leave.
    await waitFor(() =>
      expect(screen.queryByLabelText('Edit thought')).not.toBeInTheDocument(),
    )
    await user.click(await screen.findByRole('button', { name: 'Career' }))

    await user.click(screen.getByRole('button', { name: 'Close' }))

    const leaving = screen.getByLabelText('Edit thought')
    expect(leaving).toHaveClass('pop-out')
    expect(leaving).toHaveAttribute('inert')
    // Then it is gone.
    await waitFor(() =>
      expect(screen.queryByLabelText('Edit thought')).not.toBeInTheDocument(),
    )
  })

  it('keeps what was typed as soon as it starts to close', async () => {
    allowMotion(true)
    const user = userEvent.setup()
    await plantTree(user)

    await addBranch(user, 'Career')

    // The panel is still leaving, and the card already has its name.
    expect(screen.getByLabelText('Edit thought')).toHaveClass('pop-out')
    expect(getThought('Career')).toBeInTheDocument()
  })

  it('goes at once for someone who wants less motion', async () => {
    allowMotion(false)
    const user = userEvent.setup()
    await plantTree(user)
    await addBranch(user, 'Career')
    await user.click(getThought('Career'))

    await user.click(screen.getByRole('button', { name: 'Close' }))

    expect(screen.queryByLabelText('Edit thought')).not.toBeInTheDocument()
  })

  it('is replaced at once when another thought is opened', async () => {
    allowMotion(true)
    const user = userEvent.setup()
    await plantTree(user)
    await addBranch(user, 'Career')
    await addBranch(user, 'Health')
    await user.click(getThought('Career'))

    await user.click(getThought('Health'))

    expect(screen.getAllByLabelText('Edit thought')).toHaveLength(1)
    expect(screen.getByLabelText('Edit thought')).not.toHaveClass('pop-out')
    expect(screen.getByRole('textbox', { name: 'Thought text' })).toHaveValue(
      'Health',
    )
  })
})

describe('thoughts leaving the canvas', () => {
  async function addChildTree(user: User) {
    await plantTree(user)
    await addBranch(user, 'Career')
    // Naming a thought closes its panel, which takes a moment to leave.
    await screen.findByRole('button', { name: 'Career' })
    await addThoughtUnder(user, 'Career', 'Why this job?')
    await waitFor(() =>
      expect(screen.queryByLabelText('Edit thought')).not.toBeInTheDocument(),
    )
  }

  it('shrinks away, and cannot be used, when its branch is hidden', async () => {
    allowMotion(true)
    const user = userEvent.setup()
    await addChildTree(user)

    await user.click(
      screen.getByRole('button', { name: 'Hide everything under Career' }),
    )

    const leaving = screen.getByText('Why this job?').closest('div.shrink-out')
    expect(leaving).toHaveAttribute('inert')
    await waitFor(() =>
      expect(screen.queryByText('Why this job?')).not.toBeInTheDocument(),
    )
  })

  it('swaps at once, without shrinking, when the view changes', async () => {
    allowMotion(true)
    const user = userEvent.setup()
    await plantTree(user)
    await addBranch(user, 'Career')
    await screen.findByRole('button', { name: 'Career' })
    await addBranch(user, 'Health')
    await screen.findByRole('button', { name: 'Health' })
    await addThoughtUnder(user, 'Health', 'Sleep')
    await waitFor(() =>
      expect(screen.queryByLabelText('Edit thought')).not.toBeInTheDocument(),
    )

    await user.click(screen.getByRole('button', { name: 'Deep' }))

    expect(document.querySelector('.shrink-out')).toBeNull()
  })

  it('is gone at once for someone who wants less motion', async () => {
    allowMotion(false)
    const user = userEvent.setup()
    await addChildTree(user)

    await user.click(
      screen.getByRole('button', { name: 'Hide everything under Career' }),
    )

    expect(screen.queryByText('Why this job?')).not.toBeInTheDocument()
  })
})

describe('the edit panel', () => {
  const panel = () =>
    screen.getByRole('complementary', { name: 'Edit thought' })

  it('opens beside the canvas when a thought is clicked, and closes with its button', async () => {
    const user = userEvent.setup()
    await plantTree(user)
    await addBranch(user, 'Career')

    expect(
      screen.queryByRole('complementary', { name: 'Edit thought' }),
    ).not.toBeInTheDocument()

    await user.click(getThought('Career'))
    expect(panel()).toBeInTheDocument()
    expect(
      within(panel()).getByRole('textbox', { name: 'Thought text' }),
    ).toHaveValue('Career')

    await user.click(within(panel()).getByRole('button', { name: 'Close' }))
    expect(
      screen.queryByRole('complementary', { name: 'Edit thought' }),
    ).not.toBeInTheDocument()
  })

  it('keeps the title when the panel is closed with its button', async () => {
    const user = userEvent.setup()
    await plantTree(user)
    await addBranch(user, 'Career')

    await user.click(getThought('Career'))
    await user.keyboard('Work')
    await user.click(screen.getByRole('button', { name: 'Close' }))

    expect(getThought('Work')).toBeInTheDocument()
  })

  it('keeps a description, and shows it again when the thought is reopened', async () => {
    const user = userEvent.setup()
    await plantTree(user)
    await addBranch(user, 'Career')

    await user.click(getThought('Career'))
    await user.type(
      screen.getByRole('textbox', { name: 'Description' }),
      'What I do all day',
    )
    await user.click(screen.getByRole('button', { name: 'Close' }))

    await user.click(getThought('Career'))
    expect(screen.getByRole('textbox', { name: 'Description' })).toHaveValue(
      'What I do all day',
    )
  })

  it('shows the kind as chosen, and changes it', async () => {
    const user = userEvent.setup()
    await plantTree(user)
    await addBranch(user, 'Career')
    await user.click(getThought('Career'))

    const kinds = within(screen.getByRole('group', { name: 'Kind of thought' }))
    expect(kinds.getByRole('button', { name: 'Branch' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )

    await user.click(kinds.getByRole('button', { name: 'Idea' }))
    expect(kinds.getByRole('button', { name: 'Idea' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(getKindOf('Career')).toHaveTextContent('Idea')
  })

  it('lists the thoughts under the open one, and opens one when it is chosen', async () => {
    const user = userEvent.setup()
    await plantTree(user)
    await addBranch(user, 'Career')
    await addThoughtUnder(user, 'Career', 'Why this job?')
    await addThoughtUnder(user, 'Career', 'For the pay')

    await user.click(getThought('Career'))
    expect(
      within(panel()).getByRole('button', { name: 'Go to Why this job?' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Under this (2)')).toBeInTheDocument()

    await user.click(
      within(panel()).getByRole('button', { name: 'Go to For the pay' }),
    )
    expect(
      within(panel()).getByRole('textbox', { name: 'Thought text' }),
    ).toHaveValue('For the pay')
  })

  it("switches to another thought when its card is clicked, keeping the first one's text", async () => {
    const user = userEvent.setup()
    await plantTree(user)
    await addBranch(user, 'Career')
    await addBranch(user, 'Health')

    await user.click(getThought('Career'))
    await user.keyboard('Work')
    await user.click(getThought('Health'))

    expect(
      within(panel()).getByRole('textbox', { name: 'Thought text' }),
    ).toHaveValue('Health')
    expect(getThought('Work')).toBeInTheDocument()
  })

  it('keeps typed text when the panel closes without the box losing focus', async () => {
    // Safari and Firefox on a Mac do not focus a button when it is clicked, so
    // the boxes never blur. A bare click event stands in for that.
    const user = userEvent.setup()
    await plantTree(user)
    await addBranch(user, 'Career')

    await user.click(getThought('Career'))
    await user.type(
      screen.getByRole('textbox', { name: 'Description' }),
      'What I do all day',
    )
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))

    await user.click(getThought('Career'))
    expect(screen.getByRole('textbox', { name: 'Description' })).toHaveValue(
      'What I do all day',
    )
  })

  it('shows the description on the card below the title', async () => {
    const user = userEvent.setup()
    await plantTree(user)
    await addBranch(user, 'Career')

    await user.click(getThought('Career'))
    await user.type(
      screen.getByRole('textbox', { name: 'Description' }),
      'What I do all day',
    )
    await user.click(screen.getByRole('button', { name: 'Close' }))

    expect(getThought('Career')).toHaveTextContent('What I do all day')
  })

  it('keeps the title when another thought is opened without a blur', async () => {
    const user = userEvent.setup()
    await plantTree(user)
    await addBranch(user, 'Career')
    await addBranch(user, 'Health')

    await user.click(getThought('Career'))
    await user.keyboard('Work')
    fireEvent.click(getThought('Health'))

    expect(getThought('Work')).toBeInTheDocument()
  })

  it('drops what was typed when the panel is closed with Escape', async () => {
    const user = userEvent.setup()
    await plantTree(user)
    await addBranch(user, 'Career')

    await user.click(getThought('Career'))
    await user.keyboard('Work{Escape}')

    expect(getThought('Career')).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Work' }),
    ).not.toBeInTheDocument()
  })

  it('does not add a tag from an empty box', async () => {
    const user = userEvent.setup()
    await plantTree(user)
    await addBranch(user, 'Career')

    await user.click(getThought('Career'))
    await user.click(screen.getByRole('textbox', { name: 'Tag name' }))
    await user.keyboard('   ')
    await user.click(screen.getByRole('textbox', { name: 'Description' }))
    await user.click(screen.getByRole('button', { name: 'Close' }))

    expect(screen.getByRole('button', { name: 'Undo' })).toBeEnabled()
    await user.click(screen.getByRole('button', { name: 'Undo' }))
    // The one undo took back the branch, not a tag.
    expect(
      screen.queryByRole('button', { name: 'Career' }),
    ).not.toBeInTheDocument()
  })

  it('closes the panel when what is under its thought is hidden', async () => {
    const user = userEvent.setup()
    await plantTree(user)
    await addBranch(user, 'Career')
    await addThoughtUnder(user, 'Career', 'Why this job?')

    await user.click(getThought('Why this job?'))
    expect(panel()).toBeInTheDocument()
    await user.click(
      screen.getByRole('button', { name: 'Hide everything under Career' }),
    )

    expect(
      screen.queryByRole('complementary', { name: 'Edit thought' }),
    ).not.toBeInTheDocument()
  })

  it('shows no hover popover on the thought that is open', async () => {
    const user = userEvent.setup()
    await plantTree(user)
    await addBranch(user, 'Career')

    await user.click(getThought('Career'))

    const showPopover = vi.fn()
    HTMLElement.prototype.showPopover = showPopover
    try {
      await user.unhover(getThought('Career'))
      await user.hover(getThought('Career'))
      expect(showPopover).not.toHaveBeenCalled()
    } finally {
      // @ts-expect-error The test browser does not have it to begin with.
      delete HTMLElement.prototype.showPopover
    }
  })

  it('adds a thought under the open one and opens it', async () => {
    const user = userEvent.setup()
    await plantTree(user)
    await addBranch(user, 'Career')

    await user.click(getThought('Career'))
    await user.click(screen.getByRole('button', { name: 'Add child' }))

    const title = within(panel()).getByRole('textbox', { name: 'Thought text' })
    expect(title).toHaveValue('New question')
    expect(title).toHaveFocus()
  })

  it('marks the open thought on the canvas', async () => {
    const user = userEvent.setup()
    await plantTree(user)
    await addBranch(user, 'Career')

    await user.click(getThought('Career'))
    expect(getThought('Career')).toHaveClass('outline-accent')
  })

  it('deletes the open thought from the panel', async () => {
    const user = userEvent.setup()
    await plantTree(user)
    await addBranch(user, 'Career')

    await user.click(getThought('Career'))
    await user.click(
      screen.getByRole('button', {
        name: 'Delete this thought and everything under it',
      }),
    )

    expect(
      screen.queryByRole('button', { name: 'Career' }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('complementary', { name: 'Edit thought' }),
    ).not.toBeInTheDocument()
  })
})
