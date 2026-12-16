import { Outlet, useLocation } from 'react-router'
import Header from '@/components/Header'
import Starfield from '@/components/Starfield'

export default function Layout() {
  const { pathname } = useLocation()

  return (
    <div className="relative isolate flex min-h-screen flex-col overflow-hidden bg-canvas text-ink">
      <div
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_72%_45%,var(--color-canvas-glow)_0%,transparent_60%)]"
        aria-hidden="true"
      />
      <div
        className="dot-grid pointer-events-none absolute inset-0 -z-10"
        aria-hidden="true"
      />
      <Starfield />
      <Header />
      {/* Keyed by the page, so each page fades in as it is opened. */}
      <main key={pathname} className="fade-in flex flex-1 flex-col">
        <Outlet />
      </main>
    </div>
  )
}
