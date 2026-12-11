import { Download, Redo2, Search, Share2, Undo2 } from 'lucide-react'
import Logo from '@/components/Logo'
import { cn } from '@/utils/cn'
import CanvasIconButton from './CanvasIconButton'
import { floatingPanelClasses } from './styles'

type TopBarProps = {
  treeName: string
  canUndo: boolean
  canRedo: boolean
  onUndo: () => void
  onRedo: () => void
  onDownload: () => void
}

export default function TopBar({
  treeName,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onDownload,
}: TopBarProps) {
  return (
    <header
      className={cn(
        floatingPanelClasses,
        'absolute inset-x-3 top-3 flex items-center gap-3 px-4 py-2.5',
      )}
    >
      <Logo />
      <span className="h-5 w-px bg-white/10" aria-hidden="true" />
      <h1 className="truncate text-xs font-semibold text-white">{treeName}</h1>

      <div
        role="search"
        className="mx-auto hidden w-full max-w-sm items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 md:flex"
      >
        <Search className="size-3.5 text-slate-400" aria-hidden />
        <input
          type="search"
          disabled
          aria-label="Search thoughts (coming soon)"
          title="Search thoughts (coming soon)"
          placeholder="Search thoughts"
          className="min-w-0 flex-1 bg-transparent text-xs text-white placeholder:text-slate-500 disabled:cursor-not-allowed"
        />
      </div>

      <p className="ml-auto hidden text-[11px] text-slate-400 lg:block md:ml-0">
        Stored in this tab
      </p>

      <div className="ml-auto flex items-center gap-1 md:ml-0">
        <CanvasIconButton
          label="Undo"
          icon={<Undo2 className="size-4" aria-hidden />}
          isDisabled={!canUndo}
          onClick={onUndo}
        />
        <CanvasIconButton
          label="Redo"
          icon={<Redo2 className="size-4" aria-hidden />}
          isDisabled={!canRedo}
          onClick={onRedo}
        />
        <CanvasIconButton
          label="Share"
          icon={<Share2 className="size-4" aria-hidden />}
          isComingSoon
        />
        <CanvasIconButton
          label="Download tree as JSON"
          icon={<Download className="size-4" aria-hidden />}
          onClick={onDownload}
        />
      </div>
    </header>
  )
}
