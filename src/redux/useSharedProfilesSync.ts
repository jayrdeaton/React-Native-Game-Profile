import { useCallback, useEffect, useRef } from 'react'
import { AppState } from 'react-native'

import { isSharedProfileStoreAvailable, readDeletedProfiles, readSharedProfiles, recordDeletedProfile, saveSharedProfiles, subscribeSharedProfiles } from '../sharedProfileStore'
import { Profile } from '../types'

export interface UseSharedProfilesSyncOptions {
  groupId: string
  // Called with a freshly-read shared roster whenever the app returns to the foreground - the
  // App Group has no cross-process change notification, so this is what catches "edited a
  // profile in a different @tastic app, then switched back to this one." On the web it is also
  // called the moment another tab or game on the same origin saves the roster (the browser's
  // `storage` event, see subscribeSharedProfiles), so two games open side by side don't overwrite
  // each other's edits. Skipped while a syncToShared write is still in flight (see pendingWriteRef
  // below), skipped when the read fails (a failed read is not an empty roster, see
  // readSharedProfiles), and never called at all when the shared store isn't available.
  onRemoteChange: (profiles: Profile[]) => void
  // Called beside onRemoteChange, on the same occasions, with the id of every profile deleted in any app of the
  // group so far (readDeletedProfiles), when there are any: the only sign to forget what this app keeps
  // for a profile. The same ids come every time, so forgetting has to be safe to repeat. At launch, read
  // them with readDeletedProfiles beside resolveInitialProfiles.
  onDeleted?: (ids: string[]) => void
}

export interface UseSharedProfilesSyncResult {
  // Call right after applying a roster change locally (dispatching profilesActions.setAll/add/
  // update/remove) to mirror it to the shared store. No-ops when the shared store isn't available
  // - the caller is responsible for its own local persistence in that case, same as before this
  // hook existed. Fire-and-forget: never throws, never awaited by this hook itself.
  // Deleting a profile, pass its id as `deletedId`: it's recorded for the other apps before the roster is
  // saved without it.
  syncToShared: (next: Profile[], deletedId?: string) => void
}

// Bundles the two things every @tastic game needs around the shared App Group roster once
// `profiles` lives in its own Redux store: mirroring local writes out to the shared store, and
// picking up remote writes a sibling app made while this one was backgrounded. Deliberately
// separate from resolveInitialProfiles - that one's for the one-time initial load, this one's for
// the app's whole lifetime after that.
export function useSharedProfilesSync({ groupId, onRemoteChange, onDeleted }: UseSharedProfilesSyncOptions): UseSharedProfilesSyncResult {
  // True for the duration of an in-flight syncToShared write - the foreground-refresh effect below
  // skips a refresh while this is true, rather than risk reading back a pre-write snapshot and
  // handing the caller an onRemoteChange that reverts the write still landing. A ref, not state:
  // read from inside the AppState listener's closure, which is only created once per subscription
  // and would otherwise see whatever this was at mount time, forever.
  const pendingWriteRef = useRef(false)
  // Same reasoning, for onRemoteChange itself - an app typically passes an inline callback that
  // closes over its own latest dispatch/state, so the listener must always call the current one,
  // not whichever was in scope when the effect below first subscribed.
  const onRemoteChangeRef = useRef(onRemoteChange)
  const onDeletedRef = useRef(onDeleted)
  useEffect(() => {
    onRemoteChangeRef.current = onRemoteChange
    onDeletedRef.current = onDeleted
  }, [onRemoteChange, onDeleted])

  useEffect(() => {
    if (!isSharedProfileStoreAvailable) return
    let cancelled = false
    const sub = AppState.addEventListener('change', (next) => {
      if (next !== 'active' || pendingWriteRef.current) return
      Promise.all([readSharedProfiles(groupId), readDeletedProfiles(groupId)]).then(([shared, deleted]) => {
        if (cancelled) return
        if (deleted.length > 0) onDeletedRef.current?.(deleted)
        if (shared !== null) onRemoteChangeRef.current(shared)
      })
    })
    const unsubscribe = subscribeSharedProfiles(groupId, (shared) => {
      if (cancelled || pendingWriteRef.current) return
      onRemoteChangeRef.current(shared)
      // Recorded before the roster was saved, so it's there by now.
      readDeletedProfiles(groupId).then((deleted) => {
        if (!cancelled && deleted.length > 0) onDeletedRef.current?.(deleted)
      })
    })
    return () => {
      cancelled = true
      sub.remove()
      unsubscribe()
    }
  }, [groupId])

  const syncToShared = useCallback(
    (next: Profile[], deletedId?: string) => {
      if (!isSharedProfileStoreAvailable) return
      pendingWriteRef.current = true
      const saved = deletedId === undefined ? saveSharedProfiles(groupId, next) : recordDeletedProfile(groupId, deletedId).then(() => saveSharedProfiles(groupId, next))
      saved
        .catch(() => {})
        .finally(() => {
          pendingWriteRef.current = false
        })
    },
    [groupId]
  )

  return { syncToShared }
}
