import React from 'react'

export type WorktreeCardDiffStats = { added: number; removed: number }

function formatDiffCount(count: number): string {
  if (count < 1000) {
    return String(count)
  }
  if (count < 1_000_000) {
    return `${(count / 1000).toFixed(count >= 10_000 ? 0 : 1)}k`
  }
  return `${(count / 1_000_000).toFixed(count >= 10_000_000 ? 0 : 1)}m`
}

/** Fixed-width uncommitted diff counts; the title beside them is what shrinks. */
export function WorktreeCardDiffStat({
  diff
}: {
  diff: WorktreeCardDiffStats | null
}): React.JSX.Element | null {
  const added = diff?.added ?? 0
  const removed = diff?.removed ?? 0
  if (added <= 0 && removed <= 0) {
    return null
  }
  return (
    <span
      data-worktree-card-diff-stat=""
      title={`+${added} -${removed}`}
      className="inline-block w-16 shrink-0 whitespace-nowrap text-right text-[10px] leading-none tabular-nums"
    >
      {added > 0 ? (
        <span style={{ color: 'var(--git-decoration-added)' }}>+{formatDiffCount(added)}</span>
      ) : null}
      {added > 0 && removed > 0 ? ' ' : null}
      {removed > 0 ? (
        <span style={{ color: 'var(--git-decoration-deleted)' }}>-{formatDiffCount(removed)}</span>
      ) : null}
    </span>
  )
}
