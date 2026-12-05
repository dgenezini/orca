import { useEffect, useMemo, useState } from 'react'
import { LOCAL_EXECUTION_HOST_ID } from '../../../../../../shared/execution-host/execution-host'
import type { GitStatusEntry } from '../../../../../../shared/git/status/git-status-types'
import type { Repo } from '../../../../../../shared/repository/repo-types'
import type { WorktreeCardProperty } from '../../../../../../shared/ui-chrome/ui-chrome-types'
import { getWorktreeHostIdentity } from '../../../../../../shared/worktree/host-qualified-identity'
import type { Worktree } from '../../../../../../shared/worktree/types'
import type { WorkspaceCardDiffStats } from '../../../../../../shared/workspace-cards/workspace-card-facts'
import { useAppStore } from '@/store'
import { useWorktreeGitOwnerTarget } from '@/components/right-sidebar/source-control/sync/worktree-git-owner-target'
import { useNow } from '@/lib/window-activity/use-now'
import { isWindowVisible } from '@/lib/window-activity/window-visibility-interval'
import {
  resolveWorktreeGitCopyNow,
  type WorktreeGitCopy
} from '@/lib/workspace/ownership/worktree-git-copy'
import { getRuntimeGitStatus } from '@/runtime/source-control/git/runtime-git-status-client'

const DIFF_REFRESH_MS = 60_000
const inFlightDiffReads = new Map<string, Promise<GitStatusEntry[]>>()

function readGitDiffEntries({
  copy,
  worktreeId,
  worktreePath,
  identity
}: {
  copy: WorktreeGitCopy
  worktreeId: string
  worktreePath: string
  identity: string
}): Promise<GitStatusEntry[]> {
  const inFlight = inFlightDiffReads.get(identity)
  if (inFlight) {
    return inFlight
  }
  const read = getRuntimeGitStatus(
    {
      target: copy.transport,
      worktreeId,
      worktreePath,
      ...(copy.connectionId ? { connectionId: copy.connectionId } : {})
    },
    { admissionTier: 'background' }
  ).then((status) => {
    if (status.readError !== undefined) {
      throw new Error(status.readError)
    }
    return status.entries
  })
  inFlightDiffReads.set(identity, read)
  const clear = (): void => {
    if (inFlightDiffReads.get(identity) === read) {
      inFlightDiffReads.delete(identity)
    }
  }
  void read.then(clear, clear)
  return read
}

function sumDiff(entries: readonly GitStatusEntry[] | undefined): WorkspaceCardDiffStats | null {
  let added = 0
  let removed = 0
  let known = false
  for (const entry of entries ?? []) {
    if (entry.added !== undefined || entry.removed !== undefined) {
      known = true
      added += entry.added ?? 0
      removed += entry.removed ?? 0
    }
  }
  return known && (added > 0 || removed > 0) ? { added, removed } : null
}

/** Uncommitted line totals for a card's diff chip; reads the active copy's status or fetches its own. */
export function useWorktreeCardGitDiff({
  worktree,
  repo,
  cardProps
}: {
  worktree: Worktree
  repo: Repo | undefined
  cardProps: readonly WorktreeCardProperty[]
}): WorkspaceCardDiffStats | null {
  const showsGitDiff = repo !== undefined && cardProps.includes('git-diff')
  const identity = getWorktreeHostIdentity(worktree)
  const copyHostId = worktree.hostId ?? LOCAL_EXECUTION_HOST_ID
  const activeHostId = useAppStore((s) => s.activeWorkspaceExecutionHostId ?? null)
  const isActiveWorktree = useAppStore((s) => s.activeWorktreeId === worktree.id)
  // The active-worktree observer owns the shared status store; only its exact copy may read it.
  const readsStore = showsGitDiff && isActiveWorktree && activeHostId === copyHostId
  const storeEntries = useAppStore((s) =>
    readsStore ? s.gitStatusByWorktree[worktree.id] : undefined
  )
  const storeReadError = useAppStore((s) =>
    readsStore ? s.gitStatusReadErrorByWorktree[worktree.id] : undefined
  )
  const trustedStoreEntries = readsStore && storeReadError === undefined ? storeEntries : undefined
  const readsTrustedStore = trustedStoreEntries !== undefined
  const [fetched, setFetched] = useState<{ identity: string; entries: GitStatusEntry[] } | null>(
    null
  )
  const fetchedEntries = fetched?.identity === identity ? fetched.entries : undefined
  const displayEntries = readsTrustedStore ? trustedStoreEntries : fetchedEntries
  const refreshTick = useNow(DIFF_REFRESH_MS, showsGitDiff && !readsTrustedStore)
  const gitOwnerTarget = useWorktreeGitOwnerTarget(worktree.id, worktree.hostId)

  useEffect(() => {
    if (!showsGitDiff || readsTrustedStore || !gitOwnerTarget || !isWindowVisible()) {
      return
    }
    const copy = resolveWorktreeGitCopyNow(worktree.id, worktree.hostId)
    if (!copy) {
      return
    }
    let cancelled = false
    void readGitDiffEntries({
      copy,
      worktreeId: worktree.id,
      worktreePath: worktree.path,
      identity
    }).then(
      (entries) => {
        if (!cancelled) {
          setFetched({ identity, entries })
        }
      },
      () => {
        if (!cancelled) {
          setFetched(null)
        }
      }
    )
    return () => {
      cancelled = true
    }
  }, [
    gitOwnerTarget,
    identity,
    readsTrustedStore,
    refreshTick,
    showsGitDiff,
    worktree.hostId,
    worktree.id,
    worktree.path
  ])

  return useMemo(() => sumDiff(displayEntries), [displayEntries])
}
