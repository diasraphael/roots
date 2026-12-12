import { Outlet } from 'react-router'
import Starfield from '@/components/Starfield'

/** A full-screen backdrop for the tree canvas. It has no site header. */
export default function CanvasLayout() {
  return (
    <div className="relative isolate h-dvh overflow-hidden bg-canvas text-ink">
      <div
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_50%_50%,var(--color-canvas-glow)_0%,transparent_65%)]"
        aria-hidden="true"
      />
      <div
        className="dot-grid pointer-events-none absolute inset-0 -z-10"
        aria-hidden="true"
      />
      <Starfield />
      <Outlet />
    </div>
  )
}
