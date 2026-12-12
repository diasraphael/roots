import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { CirclePlus, LayoutGrid, Pencil, TreeDeciduous } from 'lucide-react'
import { cn } from '@/utils/cn'
import { floatingPanelClasses } from './styles'

type RailItemProps = {
  label: string
  icon: ReactNode
  /** Where the item goes. */
  to: string
}

const itemClasses =
  'pressable flex w-full flex-col items-center gap-1 rounded-xl px-1 py-2 text-[9px] font-medium whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-300'

function RailItem({ label, icon, to }: RailItemProps) {
  return (
    <Link
      to={to}
      className={cn(
        itemClasses,
        'text-slate-300 hover:bg-white/5 hover:text-white',
      )}
    >
      {icon}
      {label}
    </Link>
  )
}

/** The page you are on. Lit, and not a link because you are already here. */
function CurrentPageItem({
  label,
  icon,
}: Pick<RailItemProps, 'label' | 'icon'>) {
  return (
    <div
      aria-current="page"
      className={cn(itemClasses, 'bg-white/10 text-gold-300')}
    >
      {icon}
      {label}
    </div>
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
      <CurrentPageItem
        label="Editor"
        icon={<Pencil className={iconClasses} aria-hidden />}
      />
      <RailItem
        label="My Trees"
        to="/trees"
        icon={<TreeDeciduous className={iconClasses} aria-hidden />}
      />
      <RailItem
        label="New Tree"
        to="/trees/new"
        icon={<CirclePlus className={iconClasses} aria-hidden />}
      />
      <RailItem
        label="Templates"
        to="/templates"
        icon={<LayoutGrid className={iconClasses} aria-hidden />}
      />
    </nav>
  )
}
