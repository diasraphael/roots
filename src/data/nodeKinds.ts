import {
  CircleDashed,
  CircleHelp,
  GitBranch,
  Lightbulb,
  MessageSquareText,
  StickyNote,
  Target,
  type LucideIcon,
} from 'lucide-react'
import type { ChildNodeKind, NodeKind } from '@/models/tree'

type ChildKindDetails = {
  kind: ChildNodeKind
  /** The name shown to people, like "Question". */
  label: string
  icon: LucideIcon
  /** The text a new thought of this kind starts with. */
  newThoughtTitle: string
  /** The color of the kind's label and icon. A branch uses its own color. */
  color: string
}

/** Every kind a thought can have, in the order the kind menu lists them. */
export const childKinds: ChildKindDetails[] = [
  {
    kind: 'branch',
    label: 'Branch',
    icon: GitBranch,
    newThoughtTitle: 'New branch',
    color: '#6fa8ff',
  },
  {
    kind: 'question',
    label: 'Question',
    icon: CircleHelp,
    newThoughtTitle: 'New question',
    color: '#5b8def',
  },
  {
    kind: 'answer',
    label: 'Answer',
    icon: MessageSquareText,
    newThoughtTitle: 'New answer',
    color: '#3fd18a',
  },
  {
    kind: 'goal',
    label: 'Goal',
    icon: Target,
    newThoughtTitle: 'New goal',
    color: '#f2c96d',
  },
  {
    kind: 'idea',
    label: 'Idea',
    icon: Lightbulb,
    newThoughtTitle: 'New idea',
    color: '#a46bf2',
  },
  {
    kind: 'note',
    label: 'Note',
    icon: StickyNote,
    newThoughtTitle: 'New note',
    color: '#9aa4b8',
  },
  {
    kind: 'unresolved',
    label: 'Unresolved',
    icon: CircleDashed,
    newThoughtTitle: 'Still unsure',
    color: '#f29a4a',
  },
]

export function getChildKindDetails(kind: ChildNodeKind): ChildKindDetails {
  return childKinds.find((details) => details.kind === kind) ?? childKinds[0]
}

/**
 * The kind a new thought starts with when added under a node of this kind.
 * It follows how thinking usually goes: a branch holds questions, a question
 * gets answers, and an answer often raises the next question.
 */
const kindOfNewThought: Record<NodeKind, ChildNodeKind> = {
  center: 'branch',
  branch: 'question',
  question: 'answer',
  answer: 'question',
  goal: 'idea',
  idea: 'note',
  note: 'note',
  unresolved: 'question',
}

export function getKindOfNewThought(parentKind: NodeKind): ChildNodeKind {
  return kindOfNewThought[parentKind]
}
