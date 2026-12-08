import Button from '@/components/Button'
import Hero from '@/components/Hero'

export default function NotFoundPage() {
  return (
    <Hero
      eyebrow="404"
      title="Page not found"
      description="This branch doesn't lead anywhere yet."
      actions={<Button to="/">Back home</Button>}
    />
  )
}
