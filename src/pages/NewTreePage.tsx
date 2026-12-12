import { Link, useNavigate } from 'react-router'
import { X } from 'lucide-react'
import NewTreeForm from '@/components/new-tree/NewTreeForm'
import type { Tree } from '@/models/tree'
import { useTrees } from '@/store/TreesContext'

const cardClasses =
  'relative w-full max-w-[500px] rounded-3xl border border-white/10 bg-night-900/90 p-6 shadow-2xl shadow-black/40 backdrop-blur'
const closeLinkClasses =
  'absolute top-5 right-5 grid size-8 place-items-center rounded-lg bg-white/5 text-slate-300 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-300'

export default function NewTreePage() {
  const { dispatch } = useTrees()
  const navigate = useNavigate()

  function openNewTree(tree: Tree) {
    dispatch({ type: 'treeCreated', tree })
    navigate(`/trees/${tree.id}`)
  }

  return (
    <div className="flex flex-1 items-center justify-center px-4 py-8 sm:px-6">
      <div className={cardClasses}>
        <Link to="/" aria-label="Close" className={closeLinkClasses}>
          <X className="size-3.5" aria-hidden />
        </Link>

        <NewTreeForm
          onTreeReady={openNewTree}
          onBrowseTemplates={() => navigate('/templates')}
        />
      </div>
    </div>
  )
}
