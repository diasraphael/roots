import { ChevronRight } from 'lucide-react'
import type { TreeNode } from '@/models/tree'
import { cn } from '@/utils/cn'
import { floatingPanelClasses } from './styles'

type PathBreadcrumbProps = {
  /** From the center down to the thought being looked at. */
  path: TreeNode[]
}

/** The way from the center to the thought in view, as a line of names. */
export default function PathBreadcrumb({ path }: PathBreadcrumbProps) {
  return (
    <nav
      aria-label="Path"
      className={cn(
        floatingPanelClasses,
        'absolute top-20 left-1/2 z-10 hidden max-w-[min(42rem,calc(100%-28rem))] -translate-x-1/2 px-4 py-1.5 md:block',
      )}
    >
      <ol className="flex items-center gap-1.5 text-[11px] text-slate-300">
        {path.map((node, index) => {
          const isLast = index === path.length - 1
          return (
            <li
              key={node.id}
              aria-current={isLast ? 'location' : undefined}
              className={cn(
                'flex min-w-0 items-center gap-1.5',
                isLast ? 'font-semibold text-gold-300' : 'shrink-[3]',
              )}
            >
              <span className="truncate">{node.title}</span>
              {!isLast && (
                <ChevronRight
                  className="size-3 shrink-0 text-slate-500"
                  aria-hidden
                />
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
