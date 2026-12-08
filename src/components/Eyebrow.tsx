import type { ReactNode } from 'react'

export default function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <p className="text-xs font-semibold tracking-[0.2em] sm:text-[9px] text-gold-300 uppercase">
      {children}
    </p>
  )
}
