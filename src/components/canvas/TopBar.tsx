import { Download, Redo2, Search, Share2, Undo2 } from 'lucide-react'
import Logo from '@/components/Logo'
import ThemeToggle from '@/components/ThemeToggle'
import type { SaveStatus, SavesTo } from '@/store/TreesContext'
import { cn } from '@/utils/cn'
import CanvasIconButton from './CanvasIconButton'
import ComingSoonHint from './ComingSoonHint'
import { floatingPanelClasses } from './styles'
import TreeNameField from '@/components/TreeNameField'

type TopBarProps = {
  treeName: string
  onRename: (name: string) => void
  saveStatus: SaveStatus
  /** Where the tree is being saved, so the words say the right place. */
  savesTo: SavesTo
  canUndo: boolean
  canRedo: boolean
  onUndo: () => void
  onRedo: () => void
  onDownload: () => void
  /** Opens sharing as a template. Left out where there is nowhere to share. */
  onShare?: () => void
}

const saveStatusText: Record<SaveStatus, Record<SavesTo, string>> = {
  saved: {
    browser: 'Saved in this browser',
    account: 'Saved to your account',
  },
  saving: { browser: 'Saving…', account: 'Saving…' },
  failed: { browser: 'Could not save', account: 'Could not save' },
}

export default function TopBar({
  treeName,
  onRename,
  saveStatus,
  savesTo,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onDownload,
  onShare,
}: TopBarProps) {
  return (
    <header
      className={cn(
        floatingPanelClasses,
        'absolute inset-x-3 top-3 flex items-center gap-3 px-4 py-2.5',
      )}
    >
      <Logo />
      <span className="h-5 w-px bg-ink/10" aria-hidden="true" />
      <TreeNameField name={treeName} onRename={onRename} />

      <ComingSoonHint
        label="Search thoughts"
        className="mx-auto hidden w-full max-w-sm md:flex"
      >
        <div
          role="search"
          className="flex w-full items-center gap-2 rounded-xl border border-ink/10 bg-ink/5 px-3 py-1.5"
        >
          <Search className="size-3.5 text-slate-400" aria-hidden />
          <input
            type="search"
            disabled
            aria-label="Search thoughts"
            placeholder="Search thoughts"
            className="pointer-events-none min-w-0 flex-1 bg-transparent text-xs text-ink placeholder:text-slate-500"
          />
        </div>
      </ComingSoonHint>

      <p
        role="status"
        className={cn(
          'ml-auto hidden text-[11px] lg:block md:ml-0',
          saveStatus === 'failed' ? 'text-red-300' : 'text-slate-400',
        )}
      >
        {saveStatusText[saveStatus][savesTo]}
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
        {onShare && (
          <CanvasIconButton
            label="Share as template"
            icon={<Share2 className="size-4" aria-hidden />}
            onClick={onShare}
          />
        )}
        <CanvasIconButton
          label="Download tree as JSON"
          icon={<Download className="size-4" aria-hidden />}
          onClick={onDownload}
        />
        <ThemeToggle />
      </div>
    </header>
  )
}
