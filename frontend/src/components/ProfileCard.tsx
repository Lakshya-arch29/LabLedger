export interface ProfileField {
  label: string
  value: string
  mono?: boolean
  note?: string
}

interface ProfileCardProps {
  name: string
  initials: string
  idLine: string
  tag: string
  badge: string
  fields: ProfileField[]
}

export default function ProfileCard({ name, initials, idLine, tag, badge, fields }: ProfileCardProps) {
  return (
    <section className="bg-paper border border-rule rounded-[18px] p-6 sm:p-7 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <span
            aria-hidden="true"
            className="w-14 h-14 rounded-[14px] bg-pine text-pine-fg flex items-center justify-center text-[20px] font-bold shrink-0"
          >
            {initials}
          </span>
          <div>
            <h2 className="text-[22px] sm:text-[24px] font-bold tracking-[-0.025em] leading-tight text-ink">{name}</h2>
            <p className="mt-0.5 text-[13.5px] font-semibold text-pine font-mono">{idLine}</p>
          </div>
        </div>
        <span className="text-[12.5px] font-semibold px-3 py-1 rounded-full bg-pine-tint text-pine">
          {badge || tag}
        </span>
      </div>

      <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-5 border-t border-rule">
        {fields.map((f) => (
          <div key={f.label}>
            <dt className="text-[12.5px] text-ink-muted">{f.label}</dt>
            <dd className={`mt-1 text-[14.5px] font-medium text-ink break-words ${f.mono ? 'font-mono' : ''}`}>
              {f.value}
            </dd>
            {f.note && <dd className="mt-0.5 text-[12px] text-ink-faint">{f.note}</dd>}
          </div>
        ))}
      </dl>
    </section>
  )
}
