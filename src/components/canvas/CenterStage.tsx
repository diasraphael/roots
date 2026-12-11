import { glowColors } from '@/data/newTree'
import type { Tree } from '@/models/tree'
import { getNode } from '@/models/treeOperations'
import CenterFigure from './CenterFigure'
import FirstQuestionPill from './FirstQuestionPill'
import FirstQuestionSuggestions from './FirstQuestionSuggestions'
import GhostBranches from './GhostBranches'

type CenterStageProps = {
  tree: Tree
  onFirstQuestionChange: (question: string) => void
}

/** The middle of the canvas: the figure, its question and, for now, a hint. */
export default function CenterStage({
  tree,
  onFirstQuestionChange,
}: CenterStageProps) {
  const centerLabel = getNode(tree, tree.centerNodeId).title
  const glowColor = (
    glowColors.find((color) => color.id === tree.glowColorId) ?? glowColors[0]
  ).hex

  const thoughtCount = Object.keys(tree.nodesById).length - 1
  const hasThoughts = thoughtCount > 0
  const hasFirstQuestion = tree.firstQuestion !== ''

  return (
    <main className="absolute inset-0 flex flex-col items-center justify-center gap-4 px-4 pt-16 pb-20">
      {!hasThoughts && <GhostBranches />}

      <CenterFigure label={centerLabel} glowColor={glowColor} />
      <FirstQuestionPill
        question={tree.firstQuestion}
        onQuestionChange={onFirstQuestionChange}
      />

      {/* Pinned near the bottom, so the figure does not move when it goes away. */}
      {!hasFirstQuestion && !hasThoughts && (
        <div className="absolute inset-x-4 bottom-20 flex justify-center">
          <FirstQuestionSuggestions onPick={onFirstQuestionChange} />
        </div>
      )}

      {hasThoughts && (
        <p className="text-xs text-slate-400" role="status">
          This tree has {thoughtCount}{' '}
          {thoughtCount === 1 ? 'thought' : 'thoughts'}. They will appear on the
          canvas soon.
        </p>
      )}
    </main>
  )
}
