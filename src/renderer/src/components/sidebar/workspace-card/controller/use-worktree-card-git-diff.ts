import { useEffect, useMemo } from 'react'
import type { Repo } from '../../../../../../shared/repository/repo-types'
import type { WorktreeCardProperty } from '../../../../../../shared/ui-chrome/ui-chrome-types'
import type { Worktree } from '../../../../../../shared/worktree/types'
import { useAppStore } from '@/store'
import { useWorktreeGitOwnerTarget } from '@/components/right-sidebar/source-control/sync/worktree-git-owner-target'
import { getRuntimeGitStatus } from '@/runtime/source-control/git/runtime-git-status-client'

const getAppStoreState = (): ReturnType<typeof useAppStore.getState> => useAppStore.getState()

/** Uncommitted line totals for a card's diff chip; fetches status when the sidebar has none. */
export function useWorktreeCardGitDiff({
  worktree,
  repo,
  cardProps
}: {
  worktree: Worktree
  repo: Repo | undefined
  cardProps: readonly WorktreeCardProperty[]
}) {
  const gitStatusEntries = useAppStore((s) => s.gitStatusByWorktree[worktree.id])
  const gitDiffStats = useMemo(() => {
    let added = 0
    let removed = 0
    let known = false
    for (const entry of gitStatusEntries ?? []) {
      if (entry.added !== undefined || entry.removed !== undefined) {
        known = true
        added += entry.added ?? 0
        removed += entry.removed ?? 0
      }
    }
    return known && (added > 0 || removed > 0) ? { added, removed } : null
  }, [gitStatusEntries])
  const showsGitDiff = cardProps.includes('git-diff')
  const repoId = repo?.id
  const connectionId = repo?.connectionId
  const gitOwnerTarget = useWorktreeGitOwnerTarget(worktree.id, worktree.hostId)
  // The sidebar otherwise has no git status for cards outside Source Control; fetch it once.
  useEffect(() => {
    if (
      !showsGitDiff ||
      repoId === undefined ||
      gitStatusEntries !== undefined ||
      !gitOwnerTarget
    ) {
      return
    }
    const controller = new AbortController()
    void getRuntimeGitStatus(
      {
        target: gitOwnerTarget,
        worktreeId: worktree.id,
        worktreePath: worktree.path,
        ...(connectionId ? { connectionId } : {})
      },
      { admissionTier: 'background', signal: controller.signal }
    )
      .then((status) => {
        if (!controller.signal.aborted) {
          getAppStoreState().setGitStatus(worktree.id, status)
        }
      })
      .catch(() => {})
    return () => controller.abort()
  }, [
    connectionId,
    gitOwnerTarget,
    gitStatusEntries,
    repoId,
    showsGitDiff,
    worktree.hostId,
    worktree.id,
    worktree.path
  ])
  return gitDiffStats
}
