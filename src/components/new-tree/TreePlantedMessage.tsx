import Button from '@/components/Button'

type TreePlantedMessageProps = {
  treeName: string
}

/** Shown after the form is submitted. Trees are not saved anywhere yet. */
export default function TreePlantedMessage({
  treeName,
}: TreePlantedMessageProps) {
  return (
    <div role="status" className="pr-10">
      <h1 className="font-serif text-2xl font-semibold text-white">
        Your tree is planted
      </h1>
      <p className="mt-2 text-sm text-slate-300/80 sm:text-[12px]">
        “{treeName}” is ready. Saving trees isn’t built yet, so this is a
        preview of the flow.
      </p>
      <Button to="/" className="mt-6">
        Back home
      </Button>
    </div>
  )
}
