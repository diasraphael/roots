import Button from '@/components/Button'
import Logo from '@/components/Logo'

/** Shown when the address points at a tree that is not in memory. */
export default function TreeNotFound() {
  return (
    <div className="flex h-screen flex-col items-center justify-center gap-5 px-6 text-center">
      <Logo />
      <h1 className="font-serif text-3xl font-semibold text-white">
        This tree isn’t here
      </h1>
      <p className="max-w-sm text-sm text-slate-300/80">
        Trees are kept in this browser tab only, so reloading the page clears
        them. You can plant a new one, or import a tree you downloaded.
      </p>
      <Button to="/trees/new">Plant a tree</Button>
    </div>
  )
}
