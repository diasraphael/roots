import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { Sparkle, X } from 'lucide-react'
import Button from '@/components/Button'
import GlowPicker from '@/components/forms/GlowPicker'
import RadioCards from '@/components/forms/RadioCards'
import TextField from '@/components/forms/TextField'
import { glowColors, startOptions, type StartOption } from '@/data/newTree'

type Errors = { name?: string; center?: string }

function validate(name: string, center: string): Errors {
  const errors: Errors = {}
  if (!name.trim()) errors.name = 'Give your tree a name.'
  if (!center.trim()) errors.center = 'Add a short label for the center.'
  return errors
}

export default function NewTreePage() {
  const [name, setName] = useState('My Life Universe')
  const [center, setCenter] = useState('Me')
  const [question, setQuestion] = useState(
    'Who am I, and what is my purpose in life?',
  )
  const [start, setStart] = useState<StartOption['id']>('blank')
  const [glow, setGlow] = useState(glowColors[0].id)
  const [errors, setErrors] = useState<Errors>({})
  const [planted, setPlanted] = useState<string | null>(null)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const found = validate(name, center)
    setErrors(found)
    if (Object.keys(found).length === 0) setPlanted(name.trim())
  }

  return (
    <div className="flex flex-1 items-center justify-center px-4 py-8 sm:px-6">
      <section
        aria-labelledby="new-tree-title"
        className="relative w-full max-w-[500px] rounded-3xl border border-white/10 bg-night-900/90 p-6 shadow-2xl shadow-black/40 backdrop-blur"
      >
        <Link
          to="/"
          aria-label="Close"
          className="absolute top-5 right-5 grid size-8 place-items-center rounded-lg bg-white/5 text-slate-300 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-300"
        >
          <X className="size-3.5" aria-hidden />
        </Link>

        {planted ? (
          <div role="status" className="pr-10">
            <h1
              id="new-tree-title"
              className="font-serif text-2xl font-semibold text-white"
            >
              Your tree is planted
            </h1>
            <p className="mt-2 text-sm text-slate-300/80 sm:text-[12px]">
              “{planted}” is ready. Saving trees isn’t built yet, so this is a
              preview of the flow.
            </p>
            <Button to="/" className="mt-6">
              Back home
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div className="pr-10">
              <h1
                id="new-tree-title"
                className="font-serif text-2xl font-semibold text-white"
              >
                Plant a new tree
              </h1>
              <p className="mt-1.5 text-sm text-slate-300/80 sm:text-[11px]">
                Every tree begins with someone at the center.
              </p>
            </div>

            <TextField
              label="Tree name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              error={errors.name}
              autoComplete="off"
              required
            />
            <TextField
              label="Center label"
              hint="Keep it short. The center is a label, not the topic. A tree can hold any number of questions."
              value={center}
              onChange={(e) => setCenter(e.target.value)}
              error={errors.center}
              maxLength={24}
              autoComplete="off"
              required
            />
            <TextField
              label="First question (optional)"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              autoComplete="off"
            />
            <RadioCards
              legend="Start from"
              options={startOptions}
              value={start}
              onChange={setStart}
            />
            <GlowPicker
              legend="Glow"
              colors={glowColors}
              value={glow}
              onChange={setGlow}
            />

            <div className="flex justify-end gap-3 pt-2">
              <Button to="/" variant="secondary" className="px-5">
                Cancel
              </Button>
              <Button
                type="submit"
                icon={
                  <Sparkle className="size-3" fill="currentColor" aria-hidden />
                }
              >
                Create tree
              </Button>
            </div>
          </form>
        )}
      </section>
    </div>
  )
}
