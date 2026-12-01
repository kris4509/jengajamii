import { createContext } from 'react'
import type { AuthUser, ProfileInput } from './api'

export interface AuthContextValue {
  user: AuthUser | null
  loading: boolean
  error: string | null
  refresh: () => Promise<void>
  login: (email: string, password: string) => Promise<void>
  logout: () => Promise<void>
  updateProfile: (input: ProfileInput) => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)
