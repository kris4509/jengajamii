import type { AuthUser } from './api'

export type AccountRole = AuthUser['role']

export const DASHBOARD_PATHS: Record<AccountRole, string> = {
  citizen: '/citizen/dashboard',
  organisation: '/organisation/dashboard',
  administrator: '/admin/dashboard',
}

export const CHANGE_PASSWORD_PATH = '/change-password'

/** Where a signed-in user should land. A temporary password always comes first. */
export function dashboardPathForUser(user: Pick<AuthUser, 'role' | 'must_change_password'>): string {
  if (user.must_change_password) return CHANGE_PASSWORD_PATH
  return DASHBOARD_PATHS[user.role]
}
