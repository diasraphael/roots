import { Outlet } from 'react-router'
import Header from '@/components/Header'
import Starfield from '@/components/Starfield'

export default function Layout() {
  return (
    <div className="relative isolate flex min-h-screen flex-col overflow-hidden bg-night-950 text-white">
      <div
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_72%_45%,var(--color-night-800)_0%,transparent_60%)]"
        aria-hidden="true"
      />
      <Starfield />
      <Header />
      <main className="flex flex-1 flex-col">
        <Outlet />
      </main>
    </div>
  )
}
