import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { BATCHES } from '../../data/professor'
import { SUBJECT_PLANS } from '../../data/experiments'
import { formatDateTime } from '../../lib/dates'

export type AccountRole = 'professor' | 'lab_assistant' | 'student'

export interface Account {
  id: string
  role: AccountRole
  name: string
  email: string
  phone: string
  password: string
  details: { label: string; value: string }[]
  createdAt: Date
}

const ROLE_META: Record<AccountRole, { label: string; prefix: string; hint: string }> = {
  professor: { label: 'Professor', prefix: 'FAC', hint: 'Teaches a subject and sees assigned batches.' },
  lab_assistant: { label: 'Lab Assistant', prefix: 'LAB', hint: 'Runs labs, takes attendance and enters marks.' },
  student: { label: 'Student', prefix: 'COMP', hint: 'Sees own marks, attendance and notices.' },
}

const input =
  'h-10 w-full px-3 bg-canvas/60 border border-rule text-[13.5px] text-ink placeholder:text-ink-faint focus:outline-none focus:border-pine'

function randomPassword() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789'
  const pick = (n: number) => Array.from({ length: n }, () => chars[Math.floor(Math.random() * chars.length)]).join('')
  return `${pick(4)}-${pick(4)}-${pick(4)}`
}

function suggestId(role: AccountRole, existing: Account[], batch: string) {
  const count = existing.filter((a) => a.role === role).length
  if (role === 'professor') return `FAC-${2080 + count}`
  if (role === 'lab_assistant') return `LAB-${120 + count}`
  return `${batch}-${String(60 + count).padStart(3, '0')}`
}

function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="block mb-1.5 font-mono text-[10px] tracking-[0.12em] uppercase text-ink-faint">{label}</span>
      {children}
      {hint && <span className="block mt-1 text-[11.5px] text-ink-faint">{hint}</span>}
    </label>
  )
}

export default function AccountsSection({ accounts, onCreate }: { accounts: Account[]; onCreate: (a: Account) => void }) {
  const [role, setRole] = useState<AccountRole>('professor')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [batch, setBatch] = useState(BATCHES[0].id)
  const [subject, setSubject] = useState(SUBJECT_PLANS[0].code)
  const [designation, setDesignation] = useState('Assistant Professor')
  const [cabin, setCabin] = useState('')
  const [labs, setLabs] = useState('')
  const [shift, setShift] = useState('Mon–Sat · 9:00 AM – 5:00 PM')
  const [batchPicks, setBatchPicks] = useState<string[]>([])
  const [semester, setSemester] = useState('III')
  const [id, setId] = useState('')
  const [idTouched, setIdTouched] = useState(false)
  const [password, setPassword] = useState(randomPassword)
  const [showPw, setShowPw] = useState(false)
  const [error, setError] = useState('')
  const [slip, setSlip] = useState<Account | null>(null)
  const [filter, setFilter] = useState<AccountRole | 'all'>('all')

  const suggested = useMemo(() => suggestId(role, accounts, batch), [role, accounts, batch])
  const shownId = idTouched ? id : suggested
  const meta = ROLE_META[role]

  const reset = () => {
    setName(''); setEmail(''); setPhone(''); setCabin(''); setLabs(''); setBatchPicks([])
    setIdTouched(false); setId(''); setPassword(randomPassword()); setShowPw(false); setError('')
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const finalId = shownId.trim()
    if (!name.trim()) return setError('Enter the full name.')
    if (!finalId) return setError('An ID is required.')
    if (accounts.some((a) => a.id.toLowerCase() === finalId.toLowerCase())) return setError(`ID ${finalId} is already in use.`)
    if (password.length < 8) return setError('Password must be at least 8 characters.')

    const details =
      role === 'professor'
        ? [
            { label: 'Designation', value: designation },
            { label: 'Subject', value: subject },
            { label: 'Cabin', value: cabin || '—' },
            { label: 'Batches', value: batchPicks.join(', ') || 'None yet' },
          ]
        : role === 'lab_assistant'
          ? [
              { label: 'Labs', value: labs || '—' },
              { label: 'Shift', value: shift },
              { label: 'Batches', value: batchPicks.join(', ') || 'None yet' },
            ]
          : [
              { label: 'Batch', value: batch },
              { label: 'Semester', value: semester },
            ]
    const account: Account = { id: finalId, role, name: name.trim(), email: email.trim(), phone: phone.trim(), password, details, createdAt: new Date() }
    onCreate(account)
    setSlip(account)
    reset()
  }

  const toggleBatch = (b: string) => setBatchPicks((p) => (p.includes(b) ? p.filter((x) => x !== b) : [...p, b]))
  const visible = accounts.filter((a) => filter === 'all' || a.role === filter)

  return (
    <div className="space-y-10">
      <form onSubmit={submit} className="bg-paper border border-rule" aria-label="Create account">
        <div className="px-6 pt-5 pb-4 border-b border-rule">
          <div role="tablist" aria-label="Account type" className="inline-flex items-center border border-rule bg-canvas/50 p-0.5">
            {(Object.keys(ROLE_META) as AccountRole[]).map((r) => (
              <button
                key={r}
                type="button"
                role="tab"
                aria-selected={role === r}
                onClick={() => { setRole(r); setIdTouched(false); setError('') }}
                className={`h-8 px-3.5 text-[12.5px] transition-colors cursor-pointer ${role === r ? 'bg-pine text-pine-fg font-medium' : 'text-ink-muted hover:text-ink hover:bg-well'}`}
              >
                {ROLE_META[r].label}
              </button>
            ))}
          </div>
          <p className="mt-3 text-[12.5px] text-ink-muted">{meta.hint}</p>
        </div>

        <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-x-5 gap-y-4">
          <Field label="Full name"><input className={input} value={name} onChange={(e) => setName(e.target.value)} placeholder={role === 'student' ? 'Aarav Patil' : 'Prof. Name Surname'} /></Field>
          <Field label="Email"><input type="email" className={input} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@college.edu.in" /></Field>
          <Field label="Phone"><input className={`${input} font-mono`} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 98xxx xxxxx" /></Field>

          {role === 'professor' && (
            <>
              <Field label="Designation">
                <select className={input} value={designation} onChange={(e) => setDesignation(e.target.value)}>
                  {['Assistant Professor', 'Associate Professor', 'Professor', 'Visiting Faculty'].map((d) => <option key={d}>{d}</option>)}
                </select>
              </Field>
              <Field label="Subject">
                <select className={input} value={subject} onChange={(e) => setSubject(e.target.value)}>
                  {SUBJECT_PLANS.map((p) => <option key={p.code} value={p.code}>{p.name} ({p.code})</option>)}
                </select>
              </Field>
              <Field label="Cabin"><input className={input} value={cabin} onChange={(e) => setCabin(e.target.value)} placeholder="Staff Room 312, Block B" /></Field>
            </>
          )}
          {role === 'lab_assistant' && (
            <>
              <Field label="Labs assigned" hint="Separate with commas"><input className={input} value={labs} onChange={(e) => setLabs(e.target.value)} placeholder="Systems Lab 3, Systems Lab 1" /></Field>
              <Field label="Shift"><input className={input} value={shift} onChange={(e) => setShift(e.target.value)} /></Field>
            </>
          )}
          {role === 'student' && (
            <>
              <Field label="Batch">
                <select className={input} value={batch} onChange={(e) => setBatch(e.target.value)}>
                  {BATCHES.map((b) => <option key={b.id}>{b.id}</option>)}
                </select>
              </Field>
              <Field label="Semester">
                <select className={input} value={semester} onChange={(e) => setSemester(e.target.value)}>
                  {['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'].map((s) => <option key={s}>{s}</option>)}
                </select>
              </Field>
            </>
          )}

          {role !== 'student' && (
            <div className="md:col-span-2">
              <span className="block mb-1.5 font-mono text-[10px] tracking-[0.12em] uppercase text-ink-faint">Assigned batches</span>
              <div className="flex flex-wrap gap-2">
                {BATCHES.map((b) => {
                  const on = batchPicks.includes(b.id)
                  return (
                    <button
                      key={b.id}
                      type="button"
                      aria-pressed={on}
                      onClick={() => toggleBatch(b.id)}
                      className={`h-8 px-3 border text-[12px] font-mono cursor-pointer transition-colors ${on ? 'border-pine bg-pine/10 text-pine' : 'border-rule text-ink-muted hover:bg-well'}`}
                    >
                      {b.id}
                    </button>
                  )
                })}
              </div>
            </div>
          )}
        </div>

        <div className="px-6 py-5 border-t border-rule bg-canvas/40 grid grid-cols-1 md:grid-cols-2 gap-x-5 gap-y-4">
          <Field label="Login ID" hint="Suggested automatically. You can edit it.">
            <input className={`${input} font-mono`} value={shownId} onChange={(e) => { setId(e.target.value); setIdTouched(true) }} />
          </Field>
          <Field label="Temporary password" hint="Share this with the user; they sign in with the ID and this password.">
            <span className="flex gap-2">
              <input className={`${input} font-mono`} type={showPw ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} />
              <button type="button" onClick={() => setShowPw((v) => !v)} className="h-10 px-3 border border-rule text-[12px] text-ink-muted hover:bg-well cursor-pointer">{showPw ? 'Hide' : 'Show'}</button>
              <button type="button" onClick={() => { setPassword(randomPassword()); setShowPw(true) }} className="h-10 px-3 border border-rule text-[12px] text-ink-muted hover:bg-well cursor-pointer whitespace-nowrap">Generate</button>
            </span>
          </Field>
        </div>

        <div className="px-6 py-4 border-t border-rule flex flex-wrap items-center justify-between gap-3">
          <p role="alert" className="text-[12.5px] text-bad min-h-[1.25rem]">{error}</p>
          <div className="flex gap-2">
            <button type="button" onClick={reset} className="h-10 px-4 border border-rule text-[13px] text-ink-muted hover:bg-well cursor-pointer">Clear</button>
            <button type="submit" className="h-10 px-5 bg-pine text-pine-fg text-[13px] font-medium hover:opacity-90 cursor-pointer">Create {meta.label.toLowerCase()} account</button>
          </div>
        </div>
      </form>

      <section aria-label="Created accounts">
        <div className="flex flex-wrap items-end justify-between gap-3 mb-3">
          <h2 className="font-mono text-[10.5px] tracking-[0.12em] uppercase text-ink-faint">Accounts you created · {accounts.length}</h2>
          <div className="flex border border-rule bg-paper p-0.5 -mt-1">
            {(['all', 'professor', 'lab_assistant', 'student'] as const).map((f) => (
              <button key={f} type="button" onClick={() => setFilter(f)} aria-pressed={filter === f}
                className={`h-7 px-2.5 text-[11.5px] cursor-pointer ${filter === f ? 'bg-pine text-pine-fg' : 'text-ink-muted hover:bg-well'}`}>
                {f === 'all' ? 'All' : ROLE_META[f].label}
              </button>
            ))}
          </div>
        </div>
        {visible.length === 0 ? (
          <div className="border border-dashed border-rule-strong px-6 py-12 text-center">
            <p className="font-serif text-[22px] text-ink">No accounts yet</p>
            <p className="mt-1.5 text-[13px] text-ink-muted">Create one above and hand over the ID and password.</p>
          </div>
        ) : (
          <ul className="bg-paper border border-rule divide-y divide-rule">
            {visible.map((a) => (
              <li key={a.id} className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[14px] text-ink">{a.name}</p>
                  <p className="font-mono text-[11px] text-ink-faint">
                    {a.id} · {ROLE_META[a.role].label} · {formatDateTime(a.createdAt)}
                  </p>
                </div>
                <button type="button" onClick={() => setSlip(a)} className="h-8 px-3 border border-rule text-[12px] text-ink-muted hover:text-ink hover:bg-well cursor-pointer">
                  View credentials
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {slip && <CredentialSlip account={slip} onClose={() => setSlip(null)} />}
    </div>
  )
}

function CredentialSlip({ account, onClose }: { account: Account; onClose: () => void }) {
  const [copied, setCopied] = useState(false)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const text = `LabLedger sign-in\n${ROLE_META[account.role].label}: ${account.name}\nID: ${account.id}\nPassword: ${account.password}`
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Credentials">
      <button type="button" aria-label="Close" onClick={onClose} className="absolute inset-0 bg-black/40 cursor-default" />
      <div className="reveal relative w-full max-w-[460px] bg-paper border border-rule">
        <div className="absolute inset-x-0 top-0 h-[2px] bg-pine" aria-hidden="true" />
        <div className="px-6 pt-6 pb-4 border-b border-rule">
          <p className="font-mono text-[10px] tracking-[0.14em] uppercase text-ink-faint">{ROLE_META[account.role].label} credentials</p>
          <h3 className="mt-1 font-serif text-[26px] leading-tight text-ink">{account.name}</h3>
        </div>
        <dl className="px-6 py-5 space-y-4">
          <div>
            <dt className="font-mono text-[10px] tracking-[0.12em] uppercase text-ink-faint">Login ID</dt>
            <dd className="mt-1 font-mono text-[20px] text-ink">{account.id}</dd>
          </div>
          <div>
            <dt className="font-mono text-[10px] tracking-[0.12em] uppercase text-ink-faint">Password</dt>
            <dd className="mt-1 font-mono text-[20px] text-ink">{account.password}</dd>
          </div>
          {account.details.map((d) => (
            <div key={d.label} className="flex justify-between gap-4 text-[13px] border-t border-rule pt-3">
              <dt className="text-ink-faint">{d.label}</dt>
              <dd className="text-ink text-right">{d.value}</dd>
            </div>
          ))}
        </dl>
        <div className="px-6 py-4 border-t border-rule flex justify-end gap-2">
          <button type="button" onClick={onClose} className="h-9 px-4 border border-rule text-[12.5px] text-ink-muted hover:bg-well cursor-pointer">Close</button>
          <button type="button" onClick={copy} className="h-9 px-4 bg-pine text-pine-fg text-[12.5px] font-medium hover:opacity-90 cursor-pointer">{copied ? 'Copied' : 'Copy credentials'}</button>
        </div>
      </div>
    </div>
  )
}
