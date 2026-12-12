import { useEffect, useState, type ReactNode } from 'react'

type ModalDialogProps = {
  /** The id of the heading that names the dialog. */
  labelledBy: string
  /** Called once it is closed, whether by a button inside it or by Escape. */
  onClose: () => void
  /** Gets a function that closes the dialog. */
  children: (close: () => void) => ReactNode
}

/**
 * A native dialog that blocks the page while it is open. The browser keeps
 * the focus inside, closes it on Escape, and gives the focus back to the
 * button that opened it. It is shown as soon as it is put on the page, and
 * is taken off the page by whoever shows it once `onClose` is called.
 */
export default function ModalDialog({
  labelledBy,
  onClose,
  children,
}: ModalDialogProps) {
  const [dialog, setDialog] = useState<HTMLDialogElement | null>(null)

  useEffect(() => {
    if (dialog && !dialog.open) dialog.showModal()
  }, [dialog])

  return (
    <dialog
      ref={setDialog}
      aria-labelledby={labelledBy}
      onClose={onClose}
      className="m-auto w-[min(30rem,calc(100%-2rem))] rounded-3xl border border-ink/10 bg-surface p-6 text-ink shadow-2xl shadow-shade/40 backdrop:bg-scrim/70 backdrop:backdrop-blur-sm"
    >
      {children(() => dialog?.close())}
    </dialog>
  )
}
