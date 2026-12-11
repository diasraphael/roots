import { Link } from 'react-router'
import Button from '@/components/Button'
import Eyebrow from '@/components/Eyebrow'
import { useTrees } from '@/store/TreesContext'
import { getAllTrees } from '@/store/treesReducer'

export default function TreesPage() {
  const { state, isLoaded, unreadableTreeCount } = useTrees()
  const trees = getAllTrees(state)

  return (
    <section className="mx-auto w-full max-w-xl flex-1 px-6 py-10">
      <Eyebrow>My trees</Eyebrow>
      <h1 className="mt-3 font-serif text-3xl font-semibold text-white">
        Your trees
      </h1>
      <p className="mt-2 text-sm text-slate-300/80">
        Trees are saved in this browser, so they are still here after a reload.
        They do not follow you to other browsers yet, so download a tree to keep
        a copy.
      </p>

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
              <Link
                to={`/trees/${tree.id}`}
                className="block rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-semibold text-white transition-colors hover:border-white/20 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-300"
              >
                {tree.name}
              </Link>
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
