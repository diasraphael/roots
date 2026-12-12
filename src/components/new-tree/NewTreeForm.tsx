import { useState, type FormEvent } from 'react'
import { Sparkle } from 'lucide-react'
import Button from '@/components/Button'
import FileField from '@/components/forms/FileField'
import GlowPicker from '@/components/forms/GlowPicker'
import RadioCards from '@/components/forms/RadioCards'
import TextField from '@/components/forms/TextField'
import { glowColors, startOptions } from '@/data/newTree'
import { TREE_NAME_MAX_LENGTH, type Tree } from '@/models/tree'
import { loadTreeFromJson } from '@/models/treeFile'
import { createTree } from '@/models/treeOperations'
import { createId } from '@/utils/createId'

const DEFAULT_TREE_NAME = 'My Life Universe'
const DEFAULT_CENTER_LABEL = 'Me'
const DEFAULT_FIRST_QUESTION = 'Who am I, and what is my purpose in life?'
const CENTER_LABEL_MAX_LENGTH = 24
const MAX_IMPORT_FILE_BYTES = 5 * 1024 * 1024

type FormErrors = {
  treeName?: string
  centerLabel?: string
  importFile?: string
}

function findBlankTreeErrors(
  treeName: string,
  centerLabel: string,
): FormErrors {
  const errors: FormErrors = {}

  if (treeName.trim() === '') {
    errors.treeName = 'Give your tree a name.'
  }
  if (centerLabel.trim() === '') {
    errors.centerLabel = 'Add a short label for the center.'
  }

  return errors
}

type NewTreeFormProps = {
  /** Called with the new tree once the form is submitted and valid. */
  onTreeReady: (tree: Tree) => void
  /** Called when starting from a template is chosen, to pick one there. */
  onBrowseTemplates: () => void
}

export default function NewTreeForm({
  onTreeReady,
  onBrowseTemplates,
}: NewTreeFormProps) {
  const [treeName, setTreeName] = useState(DEFAULT_TREE_NAME)
  const [centerLabel, setCenterLabel] = useState(DEFAULT_CENTER_LABEL)
  const [firstQuestion, setFirstQuestion] = useState(DEFAULT_FIRST_QUESTION)
  const [startOptionId, setStartOptionId] = useState(startOptions[0].id)
  const [glowColorId, setGlowColorId] = useState(glowColors[0].id)
  const [fileToImport, setFileToImport] = useState<File | null>(null)
  const [errors, setErrors] = useState<FormErrors>({})
  // True from the moment an import starts, so a second click does nothing.
  const [isReadingFile, setIsReadingFile] = useState(false)

  const isImportSelected = startOptionId === 'import'
  const isTemplateSelected = startOptionId === 'template'

  function chooseStartOption(optionId: string) {
    setStartOptionId(optionId)
    // The file picker is rebuilt when you come back to it, so forget the old
    // file and any old error. Otherwise a file you can no longer see is used.
    setFileToImport(null)
    setErrors({})
  }

  function createBlankTree() {
    const foundErrors = findBlankTreeErrors(treeName, centerLabel)
    setErrors(foundErrors)
    if (foundErrors.treeName || foundErrors.centerLabel) return

    onTreeReady(
      createTree({
        id: createId(),
        name: treeName.trim(),
        centerLabel: centerLabel.trim(),
        firstQuestion: firstQuestion.trim(),
        glowColorId,
      }),
    )
  }

  async function importTreeFromFile() {
    if (isReadingFile) return

    if (!fileToImport) {
      setErrors({ importFile: 'Choose a Roots tree file to import.' })
      return
    }
    if (fileToImport.size > MAX_IMPORT_FILE_BYTES) {
      setErrors({ importFile: 'This file is too large. The limit is 5 MB.' })
      return
    }

    setIsReadingFile(true)
    const fileText = await readFileText(fileToImport)
    if (fileText === null) {
      showImportError('We could not read that file. Try choosing it again.')
      return
    }

    const result = loadTreeFromJson(fileText, createId())
    if (!result.ok) {
      showImportError(result.errorMessage)
      return
    }

    // On success the page moves on to the new tree, so the form stays locked.
    setErrors({})
    onTreeReady(result.tree)
  }

  function showImportError(message: string) {
    setErrors({ importFile: message })
    setIsReadingFile(false)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    // Stop the browser from reloading the page.
    event.preventDefault()

    if (isTemplateSelected) {
      onBrowseTemplates()
    } else if (isImportSelected) {
      await importTreeFromFile()
    } else {
      createBlankTree()
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <div className="pr-10">
        <h1 className="font-serif text-2xl font-semibold text-white">
          Plant a new tree
        </h1>
        <p className="mt-1.5 text-sm text-slate-300/80 sm:text-[11px]">
          Every tree begins with someone at the center.
        </p>
      </div>

      {isTemplateSelected ? (
        <p className="text-sm text-slate-300">
          Look through the trees people have shared, and start from the one you
          like. You get a copy of your own to change.
        </p>
      ) : isImportSelected ? (
        <FileField
          label="Tree file"
          accept=".json,application/json"
          hint="A .json file downloaded from Roots."
          error={errors.importFile}
          onFileChange={setFileToImport}
        />
      ) : (
        <>
          <TextField
            label="Tree name"
            value={treeName}
            onChange={(event) => setTreeName(event.target.value)}
            error={errors.treeName}
            maxLength={TREE_NAME_MAX_LENGTH}
            autoComplete="off"
            required
          />
          <TextField
            label="Center label"
            hint="Keep it short. The center is a label, not the topic. A tree can hold any number of questions."
            value={centerLabel}
            onChange={(event) => setCenterLabel(event.target.value)}
            error={errors.centerLabel}
            maxLength={CENTER_LABEL_MAX_LENGTH}
            autoComplete="off"
            required
          />
          <TextField
            label="First question (optional)"
            value={firstQuestion}
            onChange={(event) => setFirstQuestion(event.target.value)}
            autoComplete="off"
          />
        </>
      )}

      <RadioCards
        legend="Start from"
        options={startOptions}
        selectedId={startOptionId}
        onSelect={chooseStartOption}
      />
      {!isImportSelected && !isTemplateSelected && (
        <GlowPicker
          label="Glow"
          colors={glowColors}
          selectedId={glowColorId}
          onSelect={setGlowColorId}
        />
      )}

      <div className="flex justify-end gap-3 pt-2">
        <Button to="/" variant="secondary" className="px-5">
          Cancel
        </Button>
        <Button
          type="submit"
          disabled={isReadingFile}
          className="disabled:cursor-not-allowed disabled:opacity-50"
          icon={<Sparkle className="size-3" fill="currentColor" aria-hidden />}
        >
          {isTemplateSelected
            ? 'Browse templates'
            : isImportSelected
              ? 'Import tree'
              : 'Create tree'}
        </Button>
      </div>
    </form>
  )
}

/** Reads a file as text. Gives back null if the file cannot be read. */
async function readFileText(file: File): Promise<string | null> {
  try {
    return await file.text()
  } catch {
    return null
  }
}
