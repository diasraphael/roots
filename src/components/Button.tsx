import type { ComponentProps, ReactNode } from 'react'
import { Link } from 'react-router'
import { cn } from '@/utils/cn'

type Variant = 'primary' | 'secondary'

type BaseProps = {
  variant?: Variant
  icon?: ReactNode
  className?: string
  children: ReactNode
}

type LinkButtonProps = BaseProps &
  Omit<ComponentProps<typeof Link>, keyof BaseProps> & { to: string }

type NativeButtonProps = BaseProps &
  Omit<ComponentProps<'button'>, keyof BaseProps> & { to?: undefined }

export type ButtonProps = LinkButtonProps | NativeButtonProps

const base =
  'inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold sm:py-2 sm:text-[11px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-300'

const variants: Record<Variant, string> = {
  primary: 'bg-gold-300 text-night-950 hover:bg-gold-200',
  secondary:
    'border border-white/10 bg-white/5 text-white hover:border-white/20 hover:bg-white/10',
}

/** Renders a router link when `to` is given, otherwise a native button. */
export default function Button(props: ButtonProps) {
  const { variant = 'primary', icon, className, children } = props
  const classes = cn(base, variants[variant], className)
  const content = (
    <>
      {icon}
      {children}
    </>
  )

  if (props.to !== undefined) {
    const {
      to,
      variant: _v,
      icon: _i,
      className: _c,
      children: _ch,
      ...rest
    } = props
    return (
      <Link to={to} className={classes} {...rest}>
        {content}
      </Link>
    )
  }

  const {
    to: _to,
    variant: _v,
    icon: _i,
    className: _c,
    children: _ch,
    ...rest
  } = props
  return (
    <button type="button" className={classes} {...rest}>
      {content}
    </button>
  )
}
