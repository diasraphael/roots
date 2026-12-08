import { Sparkle } from 'lucide-react'
import Button from '@/components/Button'
import Hero from '@/components/Hero'
import MindMap from '@/components/mind-map/MindMap'

export default function HomePage() {
  return (
    <Hero
      eyebrow="Your mind, your universe"
      title="Every thought has a place to grow."
      description="Put yourself at the center. Ask a question, branch into answers, ideas and goals, and watch your thinking take shape as a living tree."
      actions={
        <>
          <Button
            to="/trees/new"
            icon={
              <Sparkle className="size-3" fill="currentColor" aria-hidden />
            }
          >
            Start your universe
          </Button>
          <Button to="/templates" variant="secondary">
            Explore templates
          </Button>
        </>
      }
      footnote="Free to start · Your trees stay private"
      visual={<MindMap className="w-full max-w-[400px] sm:max-w-[640px]" />}
    />
  )
}
