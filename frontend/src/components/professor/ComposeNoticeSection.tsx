import { useRef, useState, type FormEvent } from 'react'
import { BATCHES, PROFESSOR, studentsInBatch, type SentNotice } from '../../data/professor'
import { TODAY, addDays, formatDateTime, formatRelative } from '../../lib/dates'
import { FileIcon, PollIcon } from '../RoleIcons'

const MAX_BODY = 1000
const MAX_FILE_BYTES = 10 * 1024 * 1024
const MAX_OPTIONS = 5

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function toLocalInput(date: Date) {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

function defaultClose() {
  const d = addDays(TODAY, 2)
  d.setHours(18, 0, 0, 0)
  return toLocalInput(d)
}

interface ComposeNoticeSectionProps {
  sent: SentNotice[]
  onSend: (notice: SentNotice) => void
}

export default function ComposeNoticeSection({ sent, onSend }: ComposeNoticeSectionProps) {
  const [batches, setBatches] = useState<string[]>([])
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [files, setFiles] = useState<File[]>([])
  const [pollOn, setPollOn] = useState(false)
  const [question, setQuestion] = useState('')
  const [options, setOptions] = useState<string[]>(['', ''])
  const [closesAt, setClosesAt] = useState(defaultClose)
  const [errors, setErrors] = useState<string[]>([])
  const [confirmation, setConfirmation] = useState<string | null>(null)
  const fileInput = useRef<HTMLInputElement>(null)

  const allSelected = batches.length === BATCHES.length
  const recipients = BATCHES.filter((b) => batches.includes(b.id)).reduce((n, b) => n + studentsInBatch(b).length, 0)

  const toggleBatch = (id: string) => setBatches((prev) => (prev.includes(id) ? prev.filter((b) => b !== id) : [...prev, id]))

  const addFiles = (list: FileList | null) => {
    if (!list) return
    const incoming = Array.from(list)
    const tooBig = incoming.filter((f) => f.size > MAX_FILE_BYTES)
    setFiles((prev) => [...prev, ...incoming.filter((f) => f.size <= MAX_FILE_BYTES && !prev.some((p) => p.name === f.name && p.size === f.size))])
    setErrors(tooBig.length ? [`${tooBig.map((f) => f.name).join(', ')} exceeds the 10 MB limit.`] : [])
    if (fileInput.current) fileInput.current.value = ''
  }

  const reset = () => {
    setBatches([])
    setTitle('')
    setBody('')
    setFiles([])
    setPollOn(false)
    setQuestion('')
    setOptions(['', ''])
    setClosesAt(defaultClose())
    setErrors([])
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const problems: string[] = []
    if (!batches.length) problems.push('Select at least one batch.')
    if (!title.trim()) problems.push('Add a title.')
    if (!body.trim()) problems.push('Write a message.')
    const filledOptions = options.map((o) => o.trim()).filter(Boolean)
    if (pollOn) {
      if (!question.trim()) problems.push('Add a poll question.')
      if (filledOptions.length < 2) problems.push('A poll needs at least two options.')
      if (!closesAt || new Date(closesAt) <= new Date()) problems.push('Poll closing time must be in the future.')
    }
    setErrors(problems)
    if (problems.length) {
      setConfirmation(null)
      return
    }
    const notice: SentNotice = {
      id: `sent-${Date.now()}`,
      batches: [...batches].sort(),
      title: title.trim(),
      body: body.trim(),
      attachments: files.map((f) => ({ name: f.name, size: formatBytes(f.size) })),
      poll: pollOn ? { question: question.trim(), options: filledOptions, closesAt: new Date(closesAt) } : null,
      sentAt: new Date(),
    }
    onSend(notice)
    setConfirmation(`Sent to ${notice.batches.join(', ')} · ${recipients} students notified`)
    reset()
  }

  const previewOptions = options.map((o) => o.trim()).filter(Boolean)

  return (
    <div className="space-y-10">
      <div className="grid gap-6 xl:grid-cols-[1fr_400px] items-start">
        {/* Composer */}
        <form onSubmit={submit} noValidate className="bg-paper border border-rule">
          {/* Batches */}
          <fieldset className="px-6 py-5 border-b border-rule">
            <div className="flex items-baseline justify-between gap-3 mb-3">
              <legend className="font-mono text-[10.5px] tracking-[0.12em] uppercase text-ink-faint">To</legend>
              <button
                type="button"
                onClick={() => setBatches(allSelected ? [] : BATCHES.map((b) => b.id))}
                className="font-mono text-[11px] text-ink-muted hover:text-ink underline underline-offset-4 decoration-rule-strong cursor-pointer"
              >
                {allSelected ? 'Clear all' : 'All my batches'}
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {BATCHES.map((b) => {
                const on = batches.includes(b.id)
                return (
                  <button
                    key={b.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggleBatch(b.id)}
                    className={`h-9 px-3.5 inline-flex items-center gap-2 border text-[13px] transition-colors cursor-pointer ${
                      on ? 'border-pine bg-pine text-pine-fg' : 'border-rule text-ink-muted hover:text-ink hover:border-rule-strong'
                    }`}
                  >
                    <span className={`w-3 h-3 border flex items-center justify-center ${on ? 'border-pine-fg' : 'border-rule-strong'}`} aria-hidden="true">
                      {on && <span className="w-1.5 h-1.5 bg-pine-fg" />}
                    </span>
                    {b.id}
                  </button>
                )
              })}
            </div>
            <p className="mt-2.5 text-[12px] text-ink-faint">
              {batches.length ? `${recipients} students in ${batches.length} batch${batches.length === 1 ? '' : 'es'} will see this.` : 'Only students of the selected batches will see this notice.'}
            </p>
          </fieldset>

          {/* Message */}
          <div className="px-6 py-5 border-b border-rule space-y-4">
            <div>
              <label htmlFor="notice-title" className="block font-mono text-[10.5px] tracking-[0.12em] uppercase text-ink-faint mb-1.5">
                Title
              </label>
              <input
                id="notice-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={120}
                placeholder="e.g. Experiment 10 moved to Friday"
                className="w-full h-11 px-3.5 bg-canvas/60 border border-rule-strong/80 text-[14px] text-ink placeholder:text-ink-faint/70 focus:outline-none focus:bg-paper focus:border-pine"
              />
            </div>
            <div>
              <div className="flex items-baseline justify-between mb-1.5">
                <label htmlFor="notice-body" className="block font-mono text-[10.5px] tracking-[0.12em] uppercase text-ink-faint">
                  Message
                </label>
                <span className={`font-mono text-[10.5px] ${body.length > MAX_BODY * 0.9 ? 'text-warn' : 'text-ink-faint'}`}>
                  {body.length}/{MAX_BODY}
                </span>
              </div>
              <textarea
                id="notice-body"
                value={body}
                onChange={(e) => setBody(e.target.value.slice(0, MAX_BODY))}
                rows={6}
                placeholder="Write the notice for your students…"
                className="w-full px-3.5 py-3 bg-canvas/60 border border-rule-strong/80 text-[14px] leading-relaxed text-ink placeholder:text-ink-faint/70 focus:outline-none focus:bg-paper focus:border-pine resize-y"
              />
            </div>
          </div>

          {/* Attachments */}
          <div className="px-6 py-5 border-b border-rule">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="font-mono text-[10.5px] tracking-[0.12em] uppercase text-ink-faint">Attachments</p>
              <button
                type="button"
                onClick={() => fileInput.current?.click()}
                className="h-8 px-3 inline-flex items-center gap-2 border border-rule text-[12px] text-ink-muted hover:text-ink hover:bg-well transition-colors cursor-pointer"
              >
                <FileIcon className="w-3.5 h-3.5" />
                Attach files
              </button>
              <input
                ref={fileInput}
                type="file"
                multiple
                accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.zip,.png,.jpg,.jpeg"
                onChange={(e) => addFiles(e.target.files)}
                className="hidden"
              />
            </div>
            {files.length === 0 ? (
              <p className="mt-2 text-[12px] text-ink-faint">Manuals, sheets or images, up to 10 MB each.</p>
            ) : (
              <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                {files.map((f) => (
                  <li key={`${f.name}-${f.size}`} className="flex items-center gap-3 px-3 py-2 border border-rule bg-canvas/50">
                    <FileIcon className="w-4 h-4 text-ink-muted shrink-0" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[12.5px] text-ink">{f.name}</span>
                      <span className="block font-mono text-[10.5px] text-ink-faint">{formatBytes(f.size)}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setFiles((prev) => prev.filter((p) => p !== f))}
                      aria-label={`Remove ${f.name}`}
                      className="font-mono text-[11px] text-ink-faint hover:text-oxide cursor-pointer"
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Poll */}
          <div className="px-6 py-5 border-b border-rule">
            <div className="flex items-center justify-between gap-3">
              <p className="font-mono text-[10.5px] tracking-[0.12em] uppercase text-ink-faint">Poll</p>
              <button
                type="button"
                onClick={() => setPollOn((v) => !v)}
                aria-pressed={pollOn}
                className={`h-8 px-3 inline-flex items-center gap-2 border text-[12px] transition-colors cursor-pointer ${
                  pollOn ? 'border-pine text-pine bg-pine-tint' : 'border-rule text-ink-muted hover:text-ink hover:bg-well'
                }`}
              >
                <PollIcon className="w-3.5 h-3.5" />
                {pollOn ? 'Remove poll' : 'Add a poll'}
              </button>
            </div>
            {pollOn && (
              <div className="reveal mt-4 space-y-3">
                <input
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="Poll question"
                  aria-label="Poll question"
                  className="w-full h-10 px-3.5 bg-canvas/60 border border-rule-strong/80 text-[14px] text-ink placeholder:text-ink-faint/70 focus:outline-none focus:bg-paper focus:border-pine"
                />
                {options.map((opt, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <span className="w-6 font-mono text-[11px] text-ink-faint">{String.fromCharCode(65 + i)}</span>
                    <input
                      value={opt}
                      onChange={(e) => setOptions((prev) => prev.map((o, j) => (j === i ? e.target.value : o)))}
                      placeholder={`Option ${i + 1}`}
                      aria-label={`Option ${i + 1}`}
                      className="flex-1 h-9 px-3 bg-canvas/60 border border-rule text-[13px] text-ink placeholder:text-ink-faint/70 focus:outline-none focus:bg-paper focus:border-pine"
                    />
                    {options.length > 2 && (
                      <button
                        type="button"
                        onClick={() => setOptions((prev) => prev.filter((_, j) => j !== i))}
                        aria-label={`Remove option ${i + 1}`}
                        className="h-9 px-2 font-mono text-[11px] text-ink-faint hover:text-oxide cursor-pointer"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                ))}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => setOptions((prev) => [...prev, ''])}
                    disabled={options.length >= MAX_OPTIONS}
                    className="font-mono text-[11px] text-ink-muted hover:text-pine underline underline-offset-4 decoration-rule-strong cursor-pointer disabled:opacity-40 disabled:cursor-default"
                  >
                    + Add option
                  </button>
                  <label className="flex items-center gap-2 text-[12px] text-ink-muted">
                    Closes
                    <input
                      type="datetime-local"
                      value={closesAt}
                      onChange={(e) => setClosesAt(e.target.value)}
                      className="h-9 px-2.5 bg-canvas/60 border border-rule text-[12.5px] text-ink focus:outline-none focus:border-pine"
                    />
                  </label>
                </div>
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="px-6 py-5">
            {errors.length > 0 && (
              <ul role="alert" className="mb-4 px-4 py-3 border border-oxide/35 bg-oxide-tint text-oxide text-[12.5px] space-y-0.5">
                {errors.map((e) => (
                  <li key={e}>{e}</li>
                ))}
              </ul>
            )}
            {confirmation && (
              <p role="status" className="mb-4 px-4 py-3 border border-good/35 bg-good/10 text-[13px] text-ink">
                <span className="font-medium text-good">Notice sent.</span> {confirmation}
              </p>
            )}
            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => {
                  reset()
                  setConfirmation(null)
                }}
                className="font-mono text-[11px] text-ink-faint hover:text-ink underline underline-offset-4 decoration-rule-strong cursor-pointer"
              >
                Clear
              </button>
              <button
                type="submit"
                className="h-11 px-6 bg-pine hover:bg-pine-hover text-pine-fg text-[13.5px] font-medium transition-colors cursor-pointer"
              >
                Send notice
              </button>
            </div>
          </div>
        </form>

        {/* Preview */}
        <aside className="xl:sticky xl:top-28">
          <p className="mb-2.5 font-mono text-[10.5px] tracking-[0.12em] uppercase text-ink-faint">Student preview</p>
          <div className="bg-paper border border-rule p-5">
            <div className="flex items-start gap-3">
              <span className="w-9 h-9 shrink-0 border border-rule bg-well flex items-center justify-center font-serif text-[14px] text-ink" aria-hidden="true">
                {PROFESSOR.initials}
              </span>
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-2">
                  <span className="text-[13.5px] font-medium text-ink">{PROFESSOR.shortName}</span>
                  <span className="px-1.5 py-px border border-pine/30 text-pine font-mono text-[9.5px] uppercase tracking-[0.06em]">Professor</span>
                </p>
                <p className="font-mono text-[10.5px] text-ink-faint">Just now · To {batches.length ? [...batches].sort().join(', ') : '—'}</p>
              </div>
            </div>
            <p className={`mt-4 font-serif text-[19px] leading-snug ${title ? 'text-ink' : 'text-ink-faint'}`}>{title || 'Notice title'}</p>
            <p className={`mt-1.5 text-[13px] leading-relaxed whitespace-pre-line break-words ${body ? 'text-ink-muted' : 'text-ink-faint'}`}>
              {body || 'Your message will appear here.'}
            </p>
            {pollOn && (
              <div className="mt-4 border border-rule bg-canvas/50 p-3.5">
                <p className="flex items-center gap-2 text-[12.5px] font-medium text-ink">
                  <PollIcon className="w-3.5 h-3.5 text-pine" />
                  {question || 'Poll question'}
                </p>
                <div className="mt-2.5 space-y-1.5">
                  {(previewOptions.length ? previewOptions : ['Option 1', 'Option 2']).map((o, i) => (
                    <div key={i} className="flex items-center gap-2.5 px-3 py-2 border border-rule bg-paper text-[12px] text-ink">
                      <span className="w-3 h-3 rounded-full border border-rule-strong" aria-hidden="true" />
                      {o}
                    </div>
                  ))}
                </div>
                {closesAt && <p className="mt-2 font-mono text-[10px] text-ink-faint">Open until {formatDateTime(new Date(closesAt))}</p>}
              </div>
            )}
            {files.length > 0 && (
              <ul className="mt-4 space-y-1.5">
                {files.map((f) => (
                  <li key={`${f.name}-${f.size}`} className="flex items-center gap-2.5 px-3 py-2 border border-rule bg-canvas/50 text-[12px] text-ink">
                    <FileIcon className="w-4 h-4 text-ink-muted shrink-0" />
                    <span className="truncate">{f.name}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>
      </div>

      {/* Sent */}
      <section aria-label="Sent notices">
        <div className="flex items-baseline justify-between mb-3">
          <h2 className="font-serif text-[22px] text-ink">Sent notices</h2>
          <span className="font-mono text-[11px] text-ink-faint">{sent.length} sent</span>
        </div>
        <ol className="bg-paper border border-rule divide-y divide-rule">
          {sent.map((n) => (
            <li key={n.id} className="px-6 py-4 grid gap-2 md:grid-cols-[1fr_auto] md:items-start">
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-1.5">
                  {n.batches.map((b) => (
                    <span key={b} className="px-1.5 py-px border border-rule font-mono text-[10px] text-ink-muted">
                      {b}
                    </span>
                  ))}
                  {n.poll && (
                    <span className="inline-flex items-center gap-1 px-1.5 py-px border border-pine/30 text-pine font-mono text-[10px]">
                      <PollIcon className="w-3 h-3" /> Poll
                    </span>
                  )}
                  {n.attachments.length > 0 && (
                    <span className="inline-flex items-center gap-1 px-1.5 py-px border border-rule font-mono text-[10px] text-ink-muted">
                      <FileIcon className="w-3 h-3" /> {n.attachments.length} file{n.attachments.length === 1 ? '' : 's'}
                    </span>
                  )}
                </p>
                <p className="mt-2 text-[14.5px] font-medium text-ink">{n.title}</p>
                <p className="mt-0.5 text-[13px] text-ink-muted line-clamp-2">{n.body}</p>
                {n.poll && (
                  <p className="mt-1.5 text-[12px] text-ink-faint">
                    {n.poll.question} — {n.poll.options.join(' / ')}
                  </p>
                )}
              </div>
              <time
                dateTime={n.sentAt.toISOString()}
                title={formatDateTime(n.sentAt)}
                className="font-mono text-[11px] text-ink-faint md:text-right whitespace-nowrap"
              >
                {formatRelative(n.sentAt)}
              </time>
            </li>
          ))}
        </ol>
      </section>
    </div>
  )
}
