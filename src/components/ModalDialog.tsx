import { useEffect, useState, type ReactNode } from 'react'
import { canAnimate } from '@/utils/motion'

/** How long the dialog takes to leave. It matches `dialog[data-closing]` in the CSS. */
const DIALOG_EXIT_MS = 160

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
 * It fades in, and fades out before it closes, unless less motion is wanted.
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

  /** Closes the dialog, after it has faded out. */
  function close() {
    if (!dialog || !dialog.open) return
    if (!canAnimate() || dialog.hasAttribute('data-closing')) {
      dialog.close()
      return
    }
    // The CSS fades the dialog out while this is set.
    dialog.setAttribute('data-closing', '')
    window.setTimeout(() => dialog.close(), DIALOG_EXIT_MS)
  }

  return (
    <dialog
      ref={setDialog}
      aria-labelledby={labelledBy}
      // Escape fades out too, instead of closing at once.
      onCancel={(event) => {
        if (!canAnimate()) return
        event.preventDefault()
        close()
      }}
      onClose={onClose}
      className="m-auto w-[min(30rem,calc(100%-2rem))] rounded-3xl border border-ink/10 bg-surface p-6 text-ink shadow-2xl shadow-shade/40 backdrop:bg-scrim/70 backdrop:backdrop-blur-sm"
    >
      {children(close)}
    </dialog>
  )
}
