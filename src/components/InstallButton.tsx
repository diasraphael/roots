import { Download } from 'lucide-react'
import { installApp, useCanInstallApp } from '@/pwa/installApp'

/**
 * Adds Roots to this computer or phone as an app, with an icon of its own.
 * Only shown where the browser can do it, and not once it is installed.
 */
export default function InstallButton() {
  const canInstall = useCanInstallApp()
  if (!canInstall) return null

  return (
    <button
      type="button"
      onClick={() => void installApp()}
      className="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs text-slate-300 hover:bg-ink/10 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:text-[11px]"
    >
      <Download className="size-4" aria-hidden />
      <span className="max-sm:sr-only">Install app</span>
    </button>
  )
}
