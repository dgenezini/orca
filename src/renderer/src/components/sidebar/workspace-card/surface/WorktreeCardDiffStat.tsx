import React from 'react'
import { uiNumberFormat } from '@/i18n/ui-intl-formatters'
import { DiffLineCounts } from '@/components/right-sidebar/source-control/listing/diff-line-counts'
import type { WorkspaceCardDiffStats } from '../../../../../../shared/workspace-cards/workspace-card-facts'

const DIFF_COUNT_FORMAT: Intl.NumberFormatOptions = {
  notation: 'compact',
  maximumFractionDigits: 1
}

function formatDiffCount(count: number): string {
  return uiNumberFormat(DIFF_COUNT_FORMAT).format(count)
}

/** Fixed-width uncommitted diff counts; the title beside them is what shrinks. */
export function WorktreeCardDiffStat({
  diff
}: {
  diff: WorkspaceCardDiffStats | null
}): React.JSX.Element | null {
  const added = diff?.added ?? 0
  const removed = diff?.removed ?? 0
  if (added <= 0 && removed <= 0) {
    return null
  }
  return (
    <DiffLineCounts
      added={added}
      removed={removed}
      format={formatDiffCount}
      title={`+${added} -${removed}`}
      className="inline-block w-16 shrink-0 whitespace-nowrap text-right text-3xs leading-none"
    />
  )
}
