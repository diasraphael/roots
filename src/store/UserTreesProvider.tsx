import { useMemo, type ReactNode } from 'react'
import { useAuth } from '@/auth/AuthContext'
import { localTreeStorage } from '@/storage/localTreeStorage'
import { createCloudTreeStorage } from '@/storage/cloudTreeStorage'
import { createLazyTreeTable } from '@/storage/lazyTreeTable'
import { createSupabaseTreeTable } from '@/storage/supabaseTreeTable'
import type { TreeTable } from '@/storage/treeTable'
import { loadSupabaseClient } from '@/supabase/client'
import { isSupabaseConfigured } from '@/supabase/config'
import TreesProvider from './TreesProvider'

const supabaseTreeTable = isSupabaseConfigured
  ? createLazyTreeTable(async () =>
      createSupabaseTreeTable(await loadSupabaseClient()),
    )
  : null

type UserTreesProviderProps = {
  children: ReactNode
  /** The online table of trees. Null means there is none. */
  treeTable?: TreeTable | null
}

/**
 * Keeps the trees of whoever is signed in online, and the trees of someone
 * who is not in this browser. The trees are read again when that changes.
 */
export default function UserTreesProvider({
  children,
  treeTable = supabaseTreeTable,
}: UserTreesProviderProps) {
  const { status, user } = useAuth()
  const userId = user?.id ?? null

  const accountStorage = useMemo(
    () =>
      userId && treeTable ? createCloudTreeStorage(treeTable, userId) : null,
    [userId, treeTable],
  )

  // Wait to hear who is signed in, so trees are not read from the wrong place.
  if (status === 'loading') return null

  return (
    // A different person is a different set of trees, so start afresh.
    <TreesProvider
      key={userId ?? 'browser'}
      storage={accountStorage ?? localTreeStorage}
      savesTo={accountStorage ? 'account' : 'browser'}
      browserStorage={accountStorage ? localTreeStorage : undefined}
    >
      {children}
    </TreesProvider>
  )
}
