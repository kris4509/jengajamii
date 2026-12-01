import { useCallback, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import {
  ApiError,
  getCurrentUser,
  refreshCsrfToken,
  signIn,
  signOut,
  updateProfile as saveProfile,
} from './api'
import type { AuthUser, ProfileInput } from './api'
import { AuthContext } from './context'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    try {
      await refreshCsrfToken()
      setUser(await getCurrentUser())
      setError(null)
    } catch (reason) {
      if (reason instanceof ApiError && (reason.status === 401 || reason.status === 403)) {
        setUser(null)
        setError(null)
      } else {
        setError(reason instanceof Error ? reason.message : 'Unable to load your account.')
      }
    } finally {
      setLoading(false)
    }
  }, [])

  const login = useCallback(async (email: string, password: string) => {
    const account = await signIn(email, password)
    setUser(account)
    setError(null)
  }, [])

  const logout = useCallback(async () => {
    await signOut()
    setUser(null)
    setError(null)
  }, [])

  const updateAccountProfile = useCallback(async (input: ProfileInput) => {
    const account = await saveProfile(input)
    setUser(account)
    setError(null)
  }, [])

  useEffect(() => {
    let active = true

    async function loadSession() {
      try {
        await refreshCsrfToken()
        const account = await getCurrentUser()
        if (active) {
          setUser(account)
          setError(null)
        }
      } catch (reason) {
        if (!active) return
        if (reason instanceof ApiError && (reason.status === 401 || reason.status === 403)) {
          setUser(null)
          setError(null)
        } else {
          setError(reason instanceof Error ? reason.message : 'Unable to load your account.')
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    void loadSession()
    return () => {
      active = false
    }
  }, [])

  const value = useMemo(
    () => ({ user, loading, error, refresh, login, logout, updateProfile: updateAccountProfile }),
    [user, loading, error, refresh, login, logout, updateAccountProfile],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
