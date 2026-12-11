import type { ReactNode } from 'react'
import { Link } from 'react-router'
import {
  CirclePlus,
  Clock,
  LayoutGrid,
  Star,
  TreeDeciduous,
} from 'lucide-react'
import { cn } from '@/utils/cn'
import ComingSoonHint from './ComingSoonHint'
import { floatingPanelClasses } from './styles'

type RailItemProps = {
  label: string
  icon: ReactNode
  /** Where the item goes. Items without a page yet have no link. */
  to?: string
  isActive?: boolean
}

const itemClasses =
  'pressable flex w-full flex-col items-center gap-1 rounded-xl px-1 py-2 text-[9px] font-medium whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-300'

function RailItem({ label, icon, to, isActive = false }: RailItemProps) {
  if (!to) {
    return (
      <ComingSoonHint label={label} className="flex w-full">
        <button
          type="button"
          disabled
          className={cn(itemClasses, 'pointer-events-none text-slate-500')}
        >
          {icon}
          {label}
        </button>
      </ComingSoonHint>
    )
  }

  return (
    <Link
      to={to}
      // "true" because this marks the section you are in, not the exact page.
      aria-current={isActive ? 'true' : undefined}
      className={cn(
        itemClasses,
        isActive
          ? 'bg-white/10 text-gold-300'
          : 'text-slate-300 hover:bg-white/5 hover:text-white',
      )}
    >
      {icon}
      {label}
    </Link>
  )
}

export default function SideRail() {
  const iconClasses = 'size-4'

  return (
    <nav
      aria-label="Trees"
      className={cn(
        floatingPanelClasses,
        'absolute top-24 left-3 flex w-16 flex-col gap-1 p-1.5',
      )}
    >
      <RailItem
        label="My Trees"
        to="/trees"
        isActive
        icon={<TreeDeciduous className={iconClasses} aria-hidden />}
      />
      <RailItem
        label="New Tree"
        to="/trees/new"
        icon={<CirclePlus className={iconClasses} aria-hidden />}
      />
      <RailItem
        label="Templates"
        icon={<LayoutGrid className={iconClasses} aria-hidden />}
      />
      <RailItem
        label="Recent"
        icon={<Clock className={iconClasses} aria-hidden />}
      />
      <RailItem
        label="Favourites"
        icon={<Star className={iconClasses} aria-hidden />}
      />
    </nav>
  )
}
