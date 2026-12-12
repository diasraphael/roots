import { useId, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { useAuth } from '@/auth/AuthContext'
import Button from '@/components/Button'
import ModalDialog from '@/components/ModalDialog'
import TextField from '@/components/forms/TextField'
import type { Tree } from '@/models/tree'
import { toSavedTree } from '@/storage/savedTree'
import { readAuthorName, rememberAuthorName } from '@/templates/authorName'
import {
  ShareRefusedError,
  templateIdFor,
  type TemplateCatalog,
} from '@/templates/templateCatalog'
import { MAX_TEMPLATE_THOUGHTS } from '@/templates/templateLimits'
import { countThoughts } from '@/models/treeOperations'
import { formatThoughtCount } from '@/utils/formatThoughtCount'

const AUTHOR_NAME_MAX_LENGTH = 60

type ShareTemplateDialogProps = {
  tree: Tree
  catalog: TemplateCatalog
  onClose: () => void
}

/**
 * Shares a copy of the tree with everyone as a template. The person is told
 * plainly that it becomes public before they agree, and sharing the same
 * tree again replaces its template.
 */
export default function ShareTemplateDialog({
  tree,
  catalog,
  onClose,
}: ShareTemplateDialogProps) {
  const titleId = useId()
  const thoughtCount = countThoughts(tree)
  const { user } = useAuth()
  const [authorName, setAuthorName] = useState(readAuthorName)
  const [nameError, setNameError] = useState('')
  const [shareError, setShareError] = useState('')
  const [isSharing, setIsSharing] = useState(false)
  const [isShared, setIsShared] = useState(false)

  async function share(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!user || isSharing) return

    const name = authorName.trim()
    if (name === '') {
      setNameError('Add the name to show as the author.')
      return
    }

    setNameError('')
    setShareError('')
    setIsSharing(true)
    try {
      const { thoughtCount, treeJson } = toSavedTree(tree)
      await catalog.publish(user.id, {
        id: templateIdFor(tree.id),
        name: tree.name,
        authorName: name,
        thoughtCount,
        treeJson,
      })
      rememberAuthorName(name)
      setIsShared(true)
    } catch (error) {
      setShareError(
        error instanceof ShareRefusedError
          ? error.message
          : 'Could not share it. Check your connection and try again.',
      )
    } finally {
      setIsSharing(false)
    }
  }

  return (
    <ModalDialog labelledBy={titleId} onClose={onClose}>
      {(close) => (
        <>
          <h1
            id={titleId}
            className="font-serif text-2xl font-semibold text-white"
          >
            Share as a template
          </h1>

          {isShared ? (
            <>
              <p role="status" className="mt-3 text-sm text-slate-200">
                Shared. Anyone can now find “{tree.name}” under Templates.
              </p>
              <div className="mt-6 flex justify-end gap-3">
                <Button to="/templates" variant="secondary">
                  See templates
                </Button>
                <Button onClick={close} autoFocus>
                  Done
                </Button>
              </div>
            </>
          ) : thoughtCount > MAX_TEMPLATE_THOUGHTS ? (
            <>
              <p className="mt-3 text-sm text-slate-200">
                This tree has {formatThoughtCount(thoughtCount)}, which is too
                many to share. A template can have up to {MAX_TEMPLATE_THOUGHTS}
                .
              </p>
              <div className="mt-6 flex justify-end">
                <Button onClick={close}>Close</Button>
              </div>
            </>
          ) : !user ? (
            <>
              <p className="mt-3 text-sm text-slate-200">
                Sign in to share this tree as a template.
              </p>
              <div className="mt-6 flex justify-end gap-3">
                <Button variant="secondary" onClick={close}>
                  Cancel
                </Button>
                <Link
                  to="/sign-in"
                  className="inline-flex items-center justify-center rounded-xl bg-gold-300 px-4 py-2.5 text-xs font-semibold text-night-950 hover:bg-gold-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-300 sm:py-2 sm:text-[11px]"
                >
                  Sign in
                </Link>
              </div>
            </>
          ) : (
            <form onSubmit={share} noValidate className="mt-3 space-y-4">
              <p className="rounded-xl border border-gold-300/30 bg-gold-300/10 px-4 py-3 text-sm text-slate-100">
                <strong className="font-semibold">
                  Everyone will be able to see this tree
                </strong>
                , including people who are not signed in. Do not share anything
                private. Later changes to your tree are not shared until you
                share it again, and sharing it again replaces this template.
              </p>
              <TextField
                label="Name to show as the author"
                value={authorName}
                onChange={(event) => setAuthorName(event.target.value)}
                error={nameError}
                maxLength={AUTHOR_NAME_MAX_LENGTH}
                autoComplete="nickname"
                required
              />
              {shareError && (
                <p role="alert" className="text-sm text-red-300">
                  {shareError}
                </p>
              )}
              <div className="flex justify-end gap-3 pt-2">
                <Button variant="secondary" onClick={close}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={isSharing}
                  className="disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isSharing ? 'Sharing…' : 'Share with everyone'}
                </Button>
              </div>
            </form>
          )}
        </>
      )}
    </ModalDialog>
  )
}
