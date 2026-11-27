import type { CSSProperties } from 'react'

/** Inline CSS custom properties, e.g. cssVars({ '--c': '#f00' }). */
export const cssVars = (vars: Record<`--${string}`, string | number>): CSSProperties => vars as CSSProperties
