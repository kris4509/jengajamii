import { useState } from 'react'
import type { FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { changePassword, formatApiError } from '../auth/api'
import { dashboardPathForUser } from '../auth/roles'
import { useAuth } from '../auth/useAuth'
import { Layout } from '../components/Layout'
import { PasswordInput } from '../components/PasswordInput'
import { useToast } from '../components/toastContext'

export function ChangePasswordPage() {
  const { user, loading, refresh, logout } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  if (loading) {
    return (
      <Layout>
        <div className="container loading-state" role="status">Loading your account…</div>
      </Layout>
    )
  }
  if (!user) return <Navigate to="/login" replace />

  const forced = user.must_change_password

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!user) return
    setError(null)
    if (newPassword !== confirmPassword) {
      setError('The new passwords do not match.')
      return
    }
    setSubmitting(true)
    try {
      await changePassword({
        current_password: currentPassword,
        new_password: newPassword,
        new_password_confirm: confirmPassword,
      })
      await refresh()
      showToast('Password changed.')
      navigate(dashboardPathForUser({ role: user.role, must_change_password: false }), { replace: true })
    } catch (reason) {
      setError(formatApiError(reason))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Layout>
      <section className="auth-section">
        <div className="auth-card">
          <p className="eyebrow">{forced ? 'ACTION REQUIRED' : 'ACCOUNT SECURITY'}</p>
          <h1>{forced ? 'Choose a new password' : 'Change password'}</h1>
          <p className="auth-intro">
            {forced
              ? 'Your account was set up with a temporary password. Choose a new one to continue.'
              : 'Enter your current password, then choose a new one.'}
          </p>
          {error && <p className="form-error" role="alert">{error}</p>}
          <form onSubmit={handleSubmit}>
            <label>
              {forced ? 'Temporary password' : 'Current password'}
              <PasswordInput
                name="current_password"
                autoComplete="current-password"
                required
                value={currentPassword}
                onChange={setCurrentPassword}
              />
            </label>
            <label>
              New password
              <PasswordInput
                name="new_password"
                autoComplete="new-password"
                required
                value={newPassword}
                onChange={setNewPassword}
              />
            </label>
            <label>
              Confirm new password
              <PasswordInput
                name="new_password_confirm"
                autoComplete="new-password"
                required
                value={confirmPassword}
                onChange={setConfirmPassword}
              />
            </label>
            <p className="auth-intro">Use at least 10 characters. Avoid common or all-numeric passwords.</p>
            <button className="button button-orange auth-submit" type="submit" disabled={submitting}>
              {submitting ? 'Saving…' : 'Save new password'}
            </button>
          </form>
          {forced && (
            <p className="auth-switch">
              <button
                type="button"
                className="link-button"
                onClick={() => void logout().then(() => navigate('/'))}
              >
                Sign out instead
              </button>
            </p>
          )}
        </div>
      </section>
    </Layout>
  )
}
