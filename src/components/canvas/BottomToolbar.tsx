import {
  Crosshair,
  GitBranch,
  Map,
  Maximize,
  ZoomIn,
  ZoomOut,
} from 'lucide-react'
import Button from '@/components/Button'
import { cn } from '@/utils/cn'
import CanvasIconButton from './CanvasIconButton'
import { floatingPanelClasses } from './styles'

type BottomToolbarProps = {
  onAddBranch: () => void
}

/**
 * The tools along the bottom of the canvas. Zoom, fit and the map arrive
 * with canvas navigation.
 */
export default function BottomToolbar({ onAddBranch }: BottomToolbarProps) {
  const iconClasses = 'size-4'

  return (
    <div
      role="toolbar"
      aria-label="Canvas tools"
      className={cn(
        floatingPanelClasses,
        'absolute bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-1 p-1.5',
      )}
    >
      <CanvasIconButton
        label="Zoom out"
        icon={<ZoomOut className={iconClasses} aria-hidden />}
        isComingSoon
      />
      <span className="w-10 text-center text-[11px] text-slate-400">100%</span>
      <CanvasIconButton
        label="Zoom in"
        icon={<ZoomIn className={iconClasses} aria-hidden />}
        isComingSoon
      />
      <CanvasIconButton
        label="Fit tree to screen"
        icon={<Maximize className={iconClasses} aria-hidden />}
        isComingSoon
      />

      <Button
        onClick={onAddBranch}
        icon={<GitBranch className="size-3.5" aria-hidden />}
        className="mx-1 whitespace-nowrap"
      >
        Add branch
      </Button>

      <CanvasIconButton
        label="Center the tree"
        icon={<Crosshair className={iconClasses} aria-hidden />}
        isComingSoon
      />
      <CanvasIconButton
        label="Show map"
        icon={<Map className={iconClasses} aria-hidden />}
        isComingSoon
      />
    </div>
  )
}
