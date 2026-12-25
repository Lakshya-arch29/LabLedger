import { useState, type FormEvent } from 'react'
import { api, setPasswordChangeRequired } from '../lib/api'

export default function ChangePasswordCard() {
  const [oldPassword, setOldPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (busy) return
    setError(null)
    setSuccess(null)
    setBusy(true)
    try {
      const res = await api.changePassword({ oldPassword, newPassword })
      setPasswordChangeRequired(false)
      setOldPassword('')
      setNewPassword('')
      setSuccess(res.message)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="bg-paper border border-rule rounded-[18px] p-6 space-y-4 max-w-[640px]">
      <div>
        <h2 className="text-[17px] font-semibold tracking-[-0.015em] text-ink">Change password</h2>
        <p className="mt-0.5 text-[13px] text-ink-muted">Replace your current or temporary password.</p>
      </div>

      {error && (
        <div role="alert" className="px-3.5 py-2.5 rounded-[10px] border border-bad/40 bg-bad/10 text-bad text-[13px]">
          {error}
        </div>
      )}
      {success && (
        <div role="status" className="px-3.5 py-2.5 rounded-[10px] border border-good/40 bg-good/10 text-good text-[13px]">
          {success}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <label className="block">
          <span className="block mb-1.5 text-[12.5px] font-medium text-ink-muted">Current password</span>
          <input
            type="password"
            required
            value={oldPassword}
            onChange={(e) => setOldPassword(e.target.value)}
            className="h-10 w-full px-3 rounded-[10px] bg-canvas border border-rule-strong text-[13.5px] text-ink focus:outline-none focus:border-pine"
            placeholder="Current password"
          />
        </label>
        <label className="block">
          <span className="block mb-1.5 text-[12.5px] font-medium text-ink-muted">New password (min 8 chars)</span>
          <input
            type="password"
            required
            minLength={8}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="h-10 w-full px-3 rounded-[10px] bg-canvas border border-rule-strong text-[13.5px] text-ink focus:outline-none focus:border-pine"
            placeholder="New password"
          />
        </label>
      </div>

      <button
        type="submit"
        disabled={busy}
        className="h-10 px-5 rounded-[10px] bg-pine hover:bg-pine-hover text-pine-fg text-[13px] font-semibold transition-colors cursor-pointer disabled:opacity-50"
      >
        {busy ? 'Updating…' : 'Update password'}
      </button>
    </form>
  )
}
