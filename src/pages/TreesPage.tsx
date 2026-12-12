import { useRef, useState } from 'react'
import { Link } from 'react-router'
import { useAuth } from '@/auth/AuthContext'
import Button from '@/components/Button'
import Eyebrow from '@/components/Eyebrow'
import TreeListItem from '@/components/TreeListItem'
import { useTrees } from '@/store/TreesContext'
import { getAllTrees } from '@/store/treesReducer'

export default function TreesPage() {
  const {
    state,
    dispatch,
    isLoaded,
    unreadableTreeCount,
    savesTo,
    treesInBrowserCount,
    addTreesFromBrowser,
  } = useTrees()
  const { status: authStatus } = useAuth()
  const [isAddingTrees, setIsAddingTrees] = useState(false)
  const [addTreesMessage, setAddTreesMessage] = useState('')
  const trees = getAllTrees(state)
  const headingRef = useRef<HTMLHeadingElement>(null)

  function deleteTree(treeId: string) {
    dispatch({ type: 'treeDeleted', treeId })
    // The button that was pressed is gone, so keep the focus on the page.
    headingRef.current?.focus()
  }

  async function addBrowserTreesToAccount() {
    setIsAddingTrees(true)
    setAddTreesMessage('')
    try {
      const { added, failed } = await addTreesFromBrowser()
      setAddTreesMessage(
        failed > 0
          ? `Added ${added}. ${failed} could not be added, and are still in this browser.`
          : `Added ${added} to your account.`,
      )
    } catch {
      setAddTreesMessage('Could not add them. They are still in this browser.')
    } finally {
      setIsAddingTrees(false)
    }
  }

  return (
    <section className="mx-auto w-full max-w-xl flex-1 px-6 py-10">
      <Eyebrow>My trees</Eyebrow>
      <h1
        ref={headingRef}
        tabIndex={-1}
        className="mt-3 font-serif text-3xl font-semibold text-white focus:outline-none"
      >
        Your trees
      </h1>
      <p className="mt-2 text-sm text-slate-300/80">
        {savesTo === 'account' ? (
          'Trees are saved to your account, so you can open them from any browser.'
        ) : authStatus === 'unavailable' ? (
          'Trees are saved in this browser, so they are still here after a reload. They do not follow you to other browsers, so download a tree to keep a copy.'
        ) : (
          <>
            Trees are saved in this browser, so they are still here after a
            reload.{' '}
            <Link to="/sign-in" className="underline hover:text-white">
              Sign in
            </Link>{' '}
            to keep them in your account and open them from any browser.
          </>
        )}
      </p>

      {treesInBrowserCount > 0 && (
        <div className="mt-4 rounded-xl border border-white/10 bg-white/5 p-4">
          <p className="text-sm text-slate-200">
            {treesInBrowserCount === 1
              ? '1 tree is saved only in this browser.'
              : `${treesInBrowserCount} trees are saved only in this browser.`}{' '}
            Add {treesInBrowserCount === 1 ? 'it' : 'them'} to your account to
            open {treesInBrowserCount === 1 ? 'it' : 'them'} anywhere.
          </p>
          <Button
            variant="secondary"
            className="mt-3"
            disabled={isAddingTrees}
            onClick={() => void addBrowserTreesToAccount()}
          >
            {isAddingTrees ? 'Adding…' : 'Add to my account'}
          </Button>
        </div>
      )}
      {addTreesMessage && (
        <p role="status" className="mt-3 text-sm text-slate-300">
          {addTreesMessage}
        </p>
      )}

      {unreadableTreeCount > 0 && (
        <p role="status" className="mt-4 text-sm text-red-300">
          {unreadableTreeCount === 1
            ? '1 saved tree could not be read and was left out.'
            : `${unreadableTreeCount} saved trees could not be read and were left out.`}
        </p>
      )}

      {!isLoaded ? null : trees.length === 0 ? (
        <p className="mt-8 text-sm text-slate-400">You have no trees yet.</p>
      ) : (
        <ul className="mt-8 space-y-2">
          {trees.map((tree) => (
            <li key={tree.id}>
              <TreeListItem
                treeId={tree.id}
                treeName={tree.name}
                onDelete={() => deleteTree(tree.id)}
              />
            </li>
          ))}
        </ul>
      )}

      <Button to="/trees/new" className="mt-8">
        Plant a new tree
      </Button>
    </section>
  )
}
