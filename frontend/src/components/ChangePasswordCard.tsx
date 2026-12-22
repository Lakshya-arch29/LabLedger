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
    <form onSubmit={handleSubmit} className="bg-paper border border-rule p-6 space-y-4">
      <div>
        <h2 className="font-serif text-[20px] leading-tight text-ink">Change password</h2>
        <p className="mt-1 text-[12.5px] text-ink-muted">Replace your current or default password.</p>
      </div>

      {error && (
        <div role="alert" className="px-3 py-2 border border-oxide/35 bg-oxide-tint text-oxide text-[12.5px]">
          {error}
        </div>
      )}
      {success && (
        <div role="status" className="px-3 py-2 border border-good/35 bg-good/10 text-good text-[12.5px]">
          {success}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <label className="block">
          <span className="block mb-1.5 font-mono text-[10px] tracking-[0.12em] uppercase text-ink-faint">
            Current password
          </span>
          <input
            type="password"
            required
            value={oldPassword}
            onChange={(e) => setOldPassword(e.target.value)}
            className="h-10 w-full px-3 bg-canvas/60 border border-rule text-[13.5px] text-ink focus:outline-none focus:border-pine"
            placeholder="Current password"
          />
        </label>
        <label className="block">
          <span className="block mb-1.5 font-mono text-[10px] tracking-[0.12em] uppercase text-ink-faint">
            New password (min 8 chars)
          </span>
          <input
            type="password"
            required
            minLength={8}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="h-10 w-full px-3 bg-canvas/60 border border-rule text-[13.5px] text-ink focus:outline-none focus:border-pine"
            placeholder="New password"
          />
        </label>
      </div>

      <div>
        <button
          type="submit"
          disabled={busy}
          className="h-10 px-5 bg-pine hover:bg-pine-hover text-pine-fg text-[13px] font-medium transition-colors cursor-pointer disabled:opacity-60"
        >
          {busy ? 'Updating…' : 'Update password'}
        </button>
      </div>
    </form>
  )
}
