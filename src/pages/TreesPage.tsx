import { useRef, useState, type CSSProperties } from 'react'
import { Link } from 'react-router'
import { useAuth } from '@/auth/AuthContext'
import Button from '@/components/Button'
import Eyebrow from '@/components/Eyebrow'
import TreeDetail from '@/components/trees/TreeDetail'
import ListRow from '@/components/trees/ListRow'
import { countThoughts } from '@/models/treeOperations'
import { useExitingRow } from '@/hooks/useExitingRow'
import { useTrees } from '@/store/TreesContext'
import { getAllTrees } from '@/store/treesReducer'
import { formatThoughtCount } from '@/utils/formatThoughtCount'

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
  // The tree being looked at. The newest one until another is chosen, and
  // again when the one chosen is gone.
  const [chosenTreeId, setChosenTreeId] = useState<string | null>(null)
  const trees = getAllTrees(state)
  const selectedTree =
    trees.find((tree) => tree.id === chosenTreeId) ?? trees[0]
  const headingRef = useRef<HTMLHeadingElement>(null)
  const { exitingId, exit } = useExitingRow()

  function deleteTree(treeId: string) {
    // The row shrinks away, and then the tree is deleted.
    exit(treeId, () => dispatch({ type: 'treeDeleted', treeId }))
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
    <section className="mx-auto w-full max-w-5xl flex-1 px-6 py-10">
      <Eyebrow>My trees</Eyebrow>
      <h1
        ref={headingRef}
        tabIndex={-1}
        className="mt-3 font-serif text-3xl font-semibold text-ink focus:outline-none"
      >
        Your trees
      </h1>
      <p className="mt-2 max-w-xl text-sm text-slate-300/80">
        {savesTo === 'account' ? (
          'Trees are saved to your account, so you can open them from any browser.'
        ) : authStatus === 'unavailable' ? (
          'Trees are saved in this browser, so they are still here after a reload. They do not follow you to other browsers, so download a tree to keep a copy.'
        ) : (
          <>
            Trees are saved in this browser, so they are still here after a
            reload.{' '}
            <Link to="/sign-in" className="underline hover:text-ink">
              Sign in
            </Link>{' '}
            to keep them in your account and open them from any browser.
          </>
        )}
      </p>

      {treesInBrowserCount > 0 && (
        <div className="mt-4 max-w-xl rounded-xl border border-ink/10 bg-ink/5 p-4">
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
        <p role="status" className="drop-in mt-3 text-sm text-slate-300">
          {addTreesMessage}
        </p>
      )}

      {unreadableTreeCount > 0 && (
        <p role="status" className="drop-in mt-4 text-sm text-red-300">
          {unreadableTreeCount === 1
            ? '1 saved tree could not be read and was left out.'
            : `${unreadableTreeCount} saved trees could not be read and were left out.`}
        </p>
      )}

      {!isLoaded ? null : trees.length === 0 ? (
        <p className="mt-8 text-sm text-slate-400">You have no trees yet.</p>
      ) : (
        <div className="mt-8 grid gap-6 md:grid-cols-[17rem_minmax(0,1fr)]">
          <ul
            aria-label="Saved trees"
            className="space-y-2 md:max-h-[40rem] md:overflow-y-auto md:pr-1"
          >
            {trees.map((tree, index) => (
              <li
                key={tree.id}
                inert={tree.id === exitingId}
                className={tree.id === exitingId ? 'shrink-out' : 'rise-in'}
                style={{ '--i': index } as CSSProperties}
              >
                <ListRow
                  name={tree.name}
                  details={formatThoughtCount(countThoughts(tree))}
                  isSelected={tree.id === selectedTree.id}
                  onSelect={() => setChosenTreeId(tree.id)}
                />
              </li>
            ))}
          </ul>

          {/* Keyed by tree, so a question about deleting never carries over. */}
          <TreeDetail
            key={selectedTree.id}
            tree={selectedTree}
            onRename={(name) =>
              dispatch({ type: 'treeRenamed', treeId: selectedTree.id, name })
            }
            onDelete={() => deleteTree(selectedTree.id)}
          />
        </div>
      )}

      <Button to="/trees/new" className="mt-8">
        Plant a new tree
      </Button>
    </section>
  )
}
