import React from 'react'
import { cn } from '@/lib/class-names'

export function DiffLineCounts({
  added,
  removed,
  size = 'xs',
  format,
  title,
  className
}: {
  added?: number
  removed?: number
  size?: 'xs' | 'sm'
  format?: (count: number) => string
  title?: string
  className?: string
}): React.JSX.Element | null {
  const hasAdded = typeof added === 'number' && added > 0
  const hasRemoved = typeof removed === 'number' && removed > 0
  if (!hasAdded && !hasRemoved) {
    return null
  }
  const text = (count: number): string => (format ? format(count) : String(count))
  return (
    <span
      className={cn('shrink-0 tabular-nums', size === 'sm' ? 'text-xs' : 'text-[10px]', className)}
      {...(title !== undefined ? { title } : {})}
    >
      {hasAdded && <span style={{ color: 'var(--git-decoration-added)' }}>+{text(added)}</span>}
      {hasAdded && hasRemoved && <span> </span>}
      {hasRemoved && (
        <span style={{ color: 'var(--git-decoration-deleted)' }}>-{text(removed)}</span>
      )}
    </span>
  )
}
