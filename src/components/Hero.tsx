import type { CSSProperties, ReactNode } from 'react'
import Eyebrow from '@/components/Eyebrow'

type HeroProps = {
  eyebrow: string
  title: string
  description: string
  actions?: ReactNode
  footnote?: string
  /** Decorative or illustrative element shown beside the text. */
  visual?: ReactNode
}

/** The place of a part of the hero in the order they rise in. */
function place(order: number) {
  return { '--i': order } as CSSProperties
}

export default function Hero({
  eyebrow,
  title,
  description,
  actions,
  footnote,
  visual,
}: HeroProps) {
  return (
    <section className="flex flex-1 flex-col px-6 [--rise-step:90ms] sm:pr-8 sm:pl-17">
      <div className="grid flex-1 grid-cols-[minmax(0,1fr)] items-center gap-12 py-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-0">
        <div>
          <div className="rise-in" style={place(0)}>
            <Eyebrow>{eyebrow}</Eyebrow>
          </div>
          <h1
            style={place(1)}
            className="rise-in mt-4 max-w-[10.5em] font-serif text-4xl leading-[1.1] font-semibold text-ink sm:text-[44px] xl:text-6xl"
          >
            {title}
          </h1>
          <p
            style={place(2)}
            className="rise-in mt-5 max-w-sm text-sm sm:text-[13px] leading-relaxed text-slate-300/80"
          >
            {description}
          </p>
          {actions && (
            <div style={place(3)} className="rise-in mt-7 flex flex-wrap gap-3">
              {actions}
            </div>
          )}
        </div>
        {visual && (
          <div
            style={place(2)}
            className="rise-in flex justify-center lg:justify-end"
          >
            {visual}
          </div>
        )}
      </div>
      {footnote && (
        <p
          style={place(4)}
          className="rise-in pb-6 text-xs text-slate-300/70 sm:text-[11px]"
        >
          {footnote}
        </p>
      )}
    </section>
  )
}
