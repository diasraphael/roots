import { Link, Outlet } from 'react-router'

export default function Layout() {
  return (
    <div className="min-h-screen bg-white text-slate-900">
      <header className="border-b border-slate-200 px-6 py-4">
        <Link to="/" className="text-lg font-semibold">
          roots
        </Link>
      </header>
      <main className="px-6 py-8">
        <Outlet />
      </main>
    </div>
  )
}
