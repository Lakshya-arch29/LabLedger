import { useState } from 'react'
import { NOTICES, type Notice, type Poll } from '../../data/notices'
import { formatDate, formatDateTime, formatRelative } from '../../lib/dates'
import { buildPdf, downloadBlob } from '../../lib/pdf'
import { DownloadIcon, FileIcon, PollIcon } from '../RoleIcons'

type Filter = 'all' | 'unread' | 'polls' | 'files'

interface NoticesSectionProps {
  readIds: Set<string>
  votes: Record<string, string>
  onMarkRead: (id: string) => void
  onMarkAllRead: () => void
  onVote: (noticeId: string, optionId: string) => void
}

const ROLE_TONE: Record<Notice['sender']['role'], string> = {
  Professor: 'text-pine border-pine/30',
  'Lab Assistant': 'text-ink-muted border-rule-strong',
  HOD: 'text-oxide border-oxide/35',
}

export default function NoticesSection({ readIds, votes, onMarkRead, onMarkAllRead, onVote }: NoticesSectionProps) {
  const [filter, setFilter] = useState<Filter>('all')
  const unreadCount = NOTICES.filter((n) => !readIds.has(n.id)).length

  const filters: { id: Filter; label: string; count?: number }[] = [
    { id: 'all', label: 'All', count: NOTICES.length },
    { id: 'unread', label: 'Unread', count: unreadCount },
    { id: 'polls', label: 'Polls', count: NOTICES.filter((n) => n.poll).length },
    { id: 'files', label: 'Files', count: NOTICES.filter((n) => n.attachments?.length).length },
  ]

  const visible = [...NOTICES]
    .sort((a, b) => b.sentAt.getTime() - a.sentAt.getTime())
    .filter((n) => {
      if (filter === 'unread') return !readIds.has(n.id)
      if (filter === 'polls') return !!n.poll
      if (filter === 'files') return !!n.attachments?.length
      return true
    })

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div role="tablist" aria-label="Filter notices" className="flex items-center border border-rule bg-paper p-0.5 overflow-x-auto max-w-full">
          {filters.map((f) => {
            const active = filter === f.id
            return (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(f.id)}
                className={`h-8 px-3 shrink-0 inline-flex items-center gap-2 text-[12px] transition-colors cursor-pointer ${
                  active ? 'bg-pine text-pine-fg font-medium' : 'text-ink-muted hover:text-ink hover:bg-well'
                }`}
              >
                {f.label}
                <span className={`font-mono text-[10px] ${active ? 'opacity-80' : 'text-ink-faint'}`}>{f.count}</span>
              </button>
            )
          })}
        </div>
        <button
          type="button"
          onClick={onMarkAllRead}
          disabled={unreadCount === 0}
          className="font-mono text-[11px] text-ink-muted hover:text-ink underline underline-offset-4 decoration-rule-strong cursor-pointer disabled:opacity-40 disabled:no-underline disabled:cursor-default"
        >
          Mark all as read
        </button>
      </div>

      {visible.length === 0 ? (
        <div className="border border-dashed border-rule-strong px-6 py-14 text-center">
          <p className="font-serif text-[22px] text-ink">You're all caught up</p>
          <p className="mt-1.5 text-[13px] text-ink-muted">No notices match this filter.</p>
        </div>
      ) : (
        <ol className="space-y-3">
          {visible.map((notice) => (
            <NoticeCard
              key={notice.id}
              notice={notice}
              unread={!readIds.has(notice.id)}
              vote={votes[notice.id]}
              onRead={() => onMarkRead(notice.id)}
              onVote={(optionId) => onVote(notice.id, optionId)}
            />
          ))}
        </ol>
      )}
    </div>
  )
}

function NoticeCard({
  notice,
  unread,
  vote,
  onRead,
  onVote,
}: {
  notice: Notice
  unread: boolean
  vote?: string
  onRead: () => void
  onVote: (optionId: string) => void
}) {
  const { sender } = notice
  return (
    <li
      onClick={unread ? onRead : undefined}
      className={`relative bg-paper border transition-colors ${unread ? 'border-rule-strong' : 'border-rule'}`}
    >
      {unread && <span className="absolute left-0 top-0 bottom-0 w-[3px] bg-pine" aria-hidden="true" />}

      <div className="p-5 sm:p-6 grid grid-cols-[40px_1fr] gap-x-4">
        {/* Sender monogram */}
        <span className="w-10 h-10 border border-rule bg-well flex items-center justify-center font-serif text-[15px] text-ink" aria-hidden="true">
          {sender.initials}
        </span>

        <div className="min-w-0">
          {/* Meta */}
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span className="text-[14px] font-medium text-ink">{sender.name}</span>
            <span className={`px-1.5 py-px border font-mono text-[10px] uppercase tracking-[0.06em] ${ROLE_TONE[sender.role]}`}>
              {sender.role}
            </span>
            <span className="text-[12px] text-ink-faint">{sender.detail}</span>
            {unread && (
              <span className="ml-auto inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-pine">
                <span className="w-1.5 h-1.5 rounded-full bg-pine" aria-hidden="true" />
                New
              </span>
            )}
          </div>
          <p className="mt-1 font-mono text-[11px] text-ink-faint">
            <time dateTime={notice.sentAt.toISOString()} title={formatDateTime(notice.sentAt)}>
              {formatDateTime(notice.sentAt)} · {formatRelative(notice.sentAt)}
            </time>
            <span className="mx-1.5">·</span>
            To {notice.audience}
          </p>

          {/* Message */}
          <h3 className="mt-4 font-serif text-[21px] leading-snug text-ink">{notice.title}</h3>
          <p className="mt-1.5 text-[14px] leading-relaxed text-ink-muted max-w-[68ch]">{notice.body}</p>

          {notice.poll && <PollBlock poll={notice.poll} vote={vote} onVote={onVote} />}

          {notice.attachments && notice.attachments.length > 0 && (
            <ul className="mt-5 grid gap-2 sm:grid-cols-2">
              {notice.attachments.map((file) => (
                <li key={file.name} className="flex items-center gap-3 px-3 py-2.5 border border-rule bg-canvas/50">
                  <FileIcon className="w-5 h-5 text-ink-muted shrink-0" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] text-ink">{file.name}</span>
                    <span className="block font-mono text-[10.5px] text-ink-faint">PDF · {file.size}</span>
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      onRead()
                      downloadBlob(
                        buildPdf(file.description, [
                          `Shared by ${sender.name} (${sender.role}, ${sender.detail})`,
                          `For ${notice.audience} - ${formatDate(notice.sentAt)}`,
                          '',
                          notice.title,
                        ]),
                        file.name,
                      )
                    }}
                    aria-label={`Download ${file.name}`}
                    className="h-8 w-8 shrink-0 flex items-center justify-center border border-rule text-ink-muted hover:text-pine hover:border-pine/50 transition-colors cursor-pointer"
                  >
                    <DownloadIcon className="w-4 h-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </li>
  )
}

function PollBlock({ poll, vote, onVote }: { poll: Poll; vote?: string; onVote: (optionId: string) => void }) {
  const closed = poll.closesAt.getTime() < Date.now()
  const showResults = closed || !!vote
  const counts = poll.options.map((o) => o.votes + (vote === o.id ? 1 : 0))
  const total = counts.reduce((s, c) => s + c, 0)
  const leading = Math.max(...counts)

  return (
    <div className="mt-5 border border-rule bg-canvas/50 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
        <p className="flex items-center gap-2 text-[13.5px] font-medium text-ink">
          <PollIcon className="w-4 h-4 text-pine" />
          {poll.question}
        </p>
        <span className={`font-mono text-[10.5px] ${closed ? 'text-ink-faint' : 'text-pine'}`}>
          {closed ? `Closed ${formatDate(poll.closesAt)}` : `Open until ${formatDateTime(poll.closesAt)}`}
        </span>
      </div>

      <div className="space-y-2">
        {poll.options.map((option, i) => {
          const pct = total ? Math.round((counts[i] / total) * 100) : 0
          const mine = vote === option.id
          if (!showResults) {
            return (
              <button
                key={option.id}
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  onVote(option.id)
                }}
                className="w-full flex items-center gap-3 px-3.5 py-2.5 border border-rule bg-paper text-left text-[13px] text-ink hover:border-pine/60 hover:text-pine transition-colors cursor-pointer"
              >
                <span className="w-3.5 h-3.5 rounded-full border border-rule-strong shrink-0" aria-hidden="true" />
                {option.label}
              </button>
            )
          }
          return (
            <div key={option.id} className="relative overflow-hidden border border-rule bg-paper">
              <span
                className={`absolute inset-y-0 left-0 transition-[width] duration-500 ${mine ? 'bg-pine/20' : counts[i] === leading ? 'bg-ink/[0.08]' : 'bg-ink/[0.04]'}`}
                style={{ width: `${pct}%` }}
                aria-hidden="true"
              />
              <div className="relative flex items-center justify-between gap-3 px-3.5 py-2.5 text-[13px]">
                <span className={mine ? 'text-pine font-medium' : 'text-ink'}>
                  {option.label}
                  {mine && <span className="ml-2 font-mono text-[10px] uppercase tracking-[0.08em]">Your vote</span>}
                </span>
                <span className="font-mono text-[12px] text-ink-muted">{pct}%</span>
              </div>
            </div>
          )
        })}
      </div>
      <p className="mt-3 font-mono text-[10.5px] text-ink-faint">
        {total} vote{total === 1 ? '' : 's'}
        {!showResults && ' · Results appear after you vote'}
      </p>
    </div>
  )
}
