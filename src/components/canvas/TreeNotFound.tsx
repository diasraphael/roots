import Button from '@/components/Button'
import Logo from '@/components/Logo'

/** Shown when the address points at a tree that is not saved in this browser. */
export default function TreeNotFound() {
  return (
    <div className="flex h-dvh flex-col items-center justify-center gap-5 px-6 text-center">
      <Logo />
      <h1 className="font-serif text-3xl font-semibold text-white">
        This tree isn’t here
      </h1>
      <p className="max-w-sm text-sm text-slate-300/80">
        Trees are saved in the browser they were made in, so this one may have
        been made in another browser, or deleted. You can plant a new one, or
        import a tree you downloaded.
      </p>
      <Button to="/trees/new">Plant a tree</Button>
    </div>
  )
}
