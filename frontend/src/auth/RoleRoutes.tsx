import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { Layout } from '../components/Layout'
import { CHANGE_PASSWORD_PATH, dashboardPathForUser } from './roles'
import type { AccountRole } from './roles'
import { useAuth } from './useAuth'

function LoadingAccount() {
  return (
    <Layout>
      <div className="container loading-state" role="status">Loading your account…</div>
    </Layout>
  )
}

/** `/dashboard`: send each signed-in user to the dashboard for their role. */
export function DashboardRedirect() {
  const { user, loading } = useAuth()
  if (loading) return <LoadingAccount />
  if (!user) return <Navigate to="/login" replace />
  return <Navigate to={dashboardPathForUser(user)} replace />
}

/**
 * Only renders children for the given role. Anyone else is redirected: guests to
 * login, and signed-in users to their own dashboard. This is a convenience for
 * the UI. The API enforces the same rules on the server.
 */
export function RequireRole({ role, children }: { role: AccountRole; children: ReactNode }) {
  const { user, loading } = useAuth()
  if (loading) return <LoadingAccount />
  if (!user) return <Navigate to="/login" replace />
  if (user.must_change_password) return <Navigate to={CHANGE_PASSWORD_PATH} replace />
  if (user.role !== role) return <Navigate to={dashboardPathForUser(user)} replace />
  return <>{children}</>
}
