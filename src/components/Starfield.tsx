import type { CSSProperties } from 'react'
import { useColorScheme } from '@/theme/colorScheme'

type Star = {
  x: number
  y: number
  size: number
  /** Resting opacity, used when the star is static or motion is reduced. */
  opacity: number
  /** Opacity range the star pulses between when it twinkles. */
  minOpacity: number
  maxOpacity: number
  twinkles: boolean
  duration: number
  delay: number
}

type ShootingStar = {
  top: string
  left: string
  delay: number
  duration: number
}

// Seeded PRNG so the starfield is identical on every render.
function mulberry32(seed: number) {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function createStars(count: number, seed: number): Star[] {
  const random = mulberry32(seed)
  return Array.from({ length: count }, () => {
    const base = 0.1 + random() * 0.35
    const twinkles = random() < 0.6
    return {
      x: random() * 100,
      y: random() * 100,
      size: 1 + random() * 1.5,
      opacity: base,
      minOpacity: base * 0.25,
      maxOpacity: Math.min(1, base + 0.5),
      twinkles,
      duration: 2.5 + random() * 4.5,
      // Negative delay so stars start mid-cycle instead of in sync.
      delay: -random() * 7,
    }
  })
}

const stars = createStars(70, 7)

const shootingStars: ShootingStar[] = [
  { top: '12%', left: '18%', delay: 3, duration: 12 },
  { top: '34%', left: '52%', delay: 9, duration: 18 },
]

export default function Starfield() {
  const { colorScheme } = useColorScheme()

  // The sky is only there at night.
  if (colorScheme === 'light') return null

  return (
    <div
      className="pointer-events-none absolute inset-0 -z-10"
      aria-hidden="true"
    >
      {stars.map((star, i) => (
        <span
          key={i}
          className={`absolute rounded-full bg-star ${star.twinkles ? 'star-twinkle' : ''}`}
          style={
            {
              left: `${star.x}%`,
              top: `${star.y}%`,
              width: star.size,
              height: star.size,
              opacity: star.opacity,
              '--star-min': star.minOpacity,
              '--star-max': star.maxOpacity,
              animationDuration: `${star.duration}s`,
              animationDelay: `${star.delay}s`,
            } as CSSProperties
          }
        />
      ))}
      {shootingStars.map((star, i) => (
        <span
          key={i}
          className="shooting-star absolute h-px w-24"
          style={{
            top: star.top,
            left: star.left,
            animationDuration: `${star.duration}s`,
            animationDelay: `${star.delay}s`,
          }}
        />
      ))}
    </div>
  )
}
