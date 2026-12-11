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
import ComingSoonHint from './ComingSoonHint'
import { floatingPanelClasses } from './styles'

/**
 * The tools along the bottom of the canvas. Zoom, fit and the map arrive
 * with canvas navigation, and "Add branch" arrives with branches.
 */
export default function BottomToolbar() {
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

      <ComingSoonHint label="Add branch" className="mx-1 inline-flex">
        <Button
          disabled
          icon={<GitBranch className="size-3.5" aria-hidden />}
          className="pointer-events-none whitespace-nowrap disabled:opacity-50"
        >
          Add branch
        </Button>
      </ComingSoonHint>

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
