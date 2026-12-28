import { useEffect, useMemo, useState } from 'react'
import { api, ApiError, type RoleEnum, type UserDirectoryEntry } from '../lib/api'
import { btnPrimaryCls, btnSecondaryCls, inputCls } from './workbench/ui'
import { withViewTransition } from '../lib/viewTransition'

type FilterId = 'ALL' | RoleEnum

const FILTERS: { id: FilterId; label: string }[] = [
  { id: 'ALL', label: 'All' },
  { id: 'PROFESSOR', label: 'Professors' },
  { id: 'LAB_ASSISTANT', label: 'Lab Assistants' },
  { id: 'STUDENT', label: 'Students' },
  { id: 'HOD', label: 'HOD' },
]

function roleLabel(role: RoleEnum): string {
  switch (role) {
    case 'PROFESSOR':
      return 'Professor'
    case 'LAB_ASSISTANT':
      return 'Lab Assistant'
    case 'STUDENT':
      return 'Student'
    case 'HOD':
      return 'HOD'
  }
}

function roleBadgeCls(role: RoleEnum): string {
  switch (role) {
    case 'PROFESSOR':
      return 'bg-pine-tint text-pine'
    case 'LAB_ASSISTANT':
      return 'bg-good/15 text-good'
    case 'STUDENT':
      return 'bg-well text-ink-muted border border-rule-strong'
    case 'HOD':
      return 'bg-warn/15 text-warn'
  }
}

function formatAssigned(row: UserDirectoryEntry): string {
  if (row.assigned.length > 0) return row.assigned.join(', ')
  if (row.role === 'PROFESSOR') return 'None assigned'
  if (row.role === 'LAB_ASSISTANT') return 'Unassigned'
  if (row.role === 'HOD') return 'All departments'
  return '—'
}

interface HodDirectoryProps {
  onSuccess?: (msg: string) => void
  onError?: (err: unknown) => void
}

export default function HodDirectory({ onSuccess, onError }: HodDirectoryProps) {
  const [rows, setRows] = useState<UserDirectoryEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<FilterId>('ALL')
  const [query, setQuery] = useState('')
  const [editingUsername, setEditingUsername] = useState<string | null>(null)
  const [emailDraft, setEmailDraft] = useState('')
  const [savingEmail, setSavingEmail] = useState(false)

  async function loadDirectory() {
    setLoading(true)
    try {
      const data = await api.getUserDirectory()
      setRows(data)
    } catch (err) {
      onError?.(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadDirectory()
  }, [])

  function startEditEmail(row: UserDirectoryEntry) {
    setEditingUsername(row.username)
    setEmailDraft(row.email || '')
  }

  function cancelEditEmail() {
    setEditingUsername(null)
    setEmailDraft('')
  }

  async function saveEditEmail(row: UserDirectoryEntry) {
    const trimmed = emailDraft.trim()
    if (!trimmed) {
      onError?.('Enter a valid email address.')
      return
    }
    setSavingEmail(true)
    try {
      await api.updateUserEmail(row.username, { email: trimmed, version: row.version })
      onSuccess?.(`Updated email for ${row.username} to ${trimmed.toLowerCase()}.`)
      setEditingUsername(null)
      setEmailDraft('')
      await loadDirectory()
    } catch (err) {
      onError?.(err)
      if (err instanceof ApiError && err.status === 409) {
        await loadDirectory()
      }
    } finally {
      setSavingEmail(false)
    }
  }

  const counts = useMemo(() => {
    const map: Record<FilterId, number> = {
      ALL: rows.length,
      PROFESSOR: 0,
      LAB_ASSISTANT: 0,
      STUDENT: 0,
      HOD: 0,
    }
    rows.forEach((r) => {
      map[r.role]++
    })
    return map
  }, [rows])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return rows.filter((r) => {
      if (filter !== 'ALL' && r.role !== filter) return false
      if (!q) return true
      return (
        r.username.toLowerCase().includes(q) ||
        (r.email ?? '').toLowerCase().includes(q) ||
        (r.name ?? '').toLowerCase().includes(q) ||
        (r.identifier ?? '').toLowerCase().includes(q) ||
        r.assigned.some((a) => a.toLowerCase().includes(q))
      )
    })
  }, [rows, filter, query])

  const idHeader =
    filter === 'PROFESSOR'
      ? 'Faculty ID'
      : filter === 'LAB_ASSISTANT'
      ? 'Staff ID'
      : filter === 'STUDENT'
      ? 'Roll No'
      : 'ID'

  const assignedHeader =
    filter === 'PROFESSOR'
      ? 'Subjects assigned'
      : filter === 'LAB_ASSISTANT'
      ? 'Lab assigned'
      : filter === 'STUDENT'
      ? 'Batch'
      : 'Assigned'

  const showRoleCol = filter === 'ALL'
  const showIdCol = filter !== 'HOD'
  const showAssignedCol = filter !== 'HOD'

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter users by role">
          {FILTERS.map((f) => {
            const active = filter === f.id
            return (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => withViewTransition(() => setFilter(f.id))}
                className={`h-9 px-3.5 rounded-full text-[13px] font-semibold inline-flex items-center gap-2 border transition-colors cursor-pointer ${
                  active
                    ? 'bg-pine-tint text-pine border-pine/45'
                    : 'bg-paper text-ink-muted border-rule hover:text-ink hover:bg-well'
                }`}
              >
                <span>{f.label}</span>
                <span className="font-mono text-[11.5px] opacity-80">{counts[f.id]}</span>
              </button>
            )
          })}
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, email, username, ID…"
            className={`${inputCls} !h-9 sm:w-[260px]`}
          />
          <button
            type="button"
            onClick={loadDirectory}
            disabled={loading}
            className={`${btnSecondaryCls} !h-9 !px-3.5 shrink-0`}
          >
            {loading ? 'Loading…' : 'Refresh'}
          </button>
        </div>
      </div>

      <div className="reveal rounded-[16px] bg-paper border border-rule overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-rule text-[12.5px] font-medium text-ink-muted">
              {showRoleCol && <th className="px-5 py-3.5">Role</th>}
              <th className="px-5 py-3.5">Username</th>
              <th className="px-4 py-3.5">Email</th>
              {showIdCol && <th className="px-4 py-3.5">{idHeader}</th>}
              <th className="px-4 py-3.5">Name</th>
              {showAssignedCol && <th className="px-5 py-3.5">{assignedHeader}</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-rule text-[14px]">
            {loading && (
              <tr>
                <td colSpan={6} className="px-5 py-10 text-center text-ink-muted">
                  Loading users…
                </td>
              </tr>
            )}
            {!loading &&
              filtered.map((row) => (
                <tr key={row.username} className="hover:bg-well/40 transition-colors">
                  {showRoleCol && (
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <span className={`inline-block text-[12px] font-semibold px-2.5 py-0.5 rounded-full ${roleBadgeCls(row.role)}`}>
                        {roleLabel(row.role)}
                      </span>
                    </td>
                  )}
                  <td className="px-5 py-3.5 font-mono font-semibold text-ink whitespace-nowrap">
                    {row.username}
                  </td>
                  <td className="px-4 py-3.5 font-mono text-[13px] text-ink-muted whitespace-nowrap">
                    {editingUsername === row.username ? (
                      <div className="flex items-center gap-2">
                        <input
                          type="email"
                          autoFocus
                          value={emailDraft}
                          onChange={(e) => setEmailDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') saveEditEmail(row)
                            if (e.key === 'Escape') cancelEditEmail()
                          }}
                          className={`${inputCls} !h-8 !py-0 w-[210px] text-[13px]`}
                          placeholder="user@example.com"
                        />
                        <button
                          type="button"
                          disabled={savingEmail}
                          onClick={() => saveEditEmail(row)}
                          className={`${btnPrimaryCls} !h-8 !px-3 text-[12px]`}
                        >
                          {savingEmail ? '…' : 'Save'}
                        </button>
                        <button
                          type="button"
                          disabled={savingEmail}
                          onClick={cancelEditEmail}
                          className={`${btnSecondaryCls} !h-8 !px-2.5 text-[12px]`}
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2.5">
                        <span>{row.email || '—'}</span>
                        <button
                          type="button"
                          onClick={() => startEditEmail(row)}
                          className="text-[12px] font-sans font-medium text-pine underline cursor-pointer"
                        >
                          Edit
                        </button>
                      </div>
                    )}
                  </td>
                  {showIdCol && (
                    <td className="px-4 py-3.5 font-mono text-ink whitespace-nowrap">
                      {row.identifier || '—'}
                    </td>
                  )}
                  <td className="px-4 py-3.5 font-medium text-ink whitespace-nowrap">
                    {row.name || '—'}
                  </td>
                  {showAssignedCol && (
                    <td className="px-5 py-3.5 text-ink-muted">
                      {formatAssigned(row)}
                    </td>
                  )}
                </tr>
              ))}
            {!loading && filtered.length === 0 && (
              <tr>
                <td colSpan={6} className="px-5 py-10 text-center text-ink-muted">
                  {rows.length === 0 ? 'No users found.' : 'No users match the selected filter or search.'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
