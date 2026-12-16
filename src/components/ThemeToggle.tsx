import { Moon, Sun } from 'lucide-react'
import { cn } from '@/utils/cn'
import { useColorScheme } from '@/theme/colorScheme'

type ThemeToggleProps = {
  className?: string
}

/** A button that switches the page between light and dark. */
export default function ThemeToggle({ className }: ThemeToggleProps) {
  const { colorScheme, toggleColorScheme } = useColorScheme()
  const target = colorScheme === 'dark' ? 'light' : 'dark'
  const Icon = colorScheme === 'dark' ? Sun : Moon

  return (
    <button
      type="button"
      onClick={toggleColorScheme}
      aria-label={`Switch to ${target} theme`}
      title={`Switch to ${target} theme`}
      className={cn(
        'grid size-8 shrink-0 cursor-pointer place-items-center rounded-lg text-slate-300 hover:bg-ink/10 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
        className,
      )}
    >
      <Icon className="spin-in size-4" aria-hidden />
    </button>
  )
}
