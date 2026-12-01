import { CheckSealIcon } from './RoleIcons'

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
  const odd = fields.length % 2 === 1
  return (
    <div className="bg-paper border border-rule grid grid-cols-1 md:grid-cols-[260px_1fr]">
      <div className="p-6 sm:p-7 border-b md:border-b-0 md:border-r border-rule flex flex-col">
        <div
          aria-hidden="true"
          className="relative aspect-[4/5] w-full max-w-[220px] mx-auto md:mx-0 border border-rule bg-well flex items-center justify-center overflow-hidden"
        >
          <span className="font-serif text-[72px] leading-none tracking-[-0.03em] text-ink-muted">{initials}</span>
          <span className="absolute bottom-3 left-0 right-0 text-center font-mono text-[9.5px] tracking-[0.16em] uppercase text-ink-faint">
            {tag}
          </span>
        </div>
        <div className="mt-5 text-center md:text-left">
          <p className="font-serif text-[24px] leading-tight text-ink">{name}</p>
          <p className="mt-1 font-mono text-[12px] text-ink-muted">{idLine}</p>
          <span className="mt-4 inline-flex items-center gap-1.5 px-2.5 py-1 border border-pine/30 bg-pine-tint text-pine font-mono text-[10px] tracking-[0.1em] uppercase">
            <CheckSealIcon className="w-3 h-3" />
            {badge}
          </span>
        </div>
      </div>

      <dl className="grid grid-cols-1 sm:grid-cols-2">
        {fields.map((f, i) => {
          const last = i === fields.length - 1
          const spansRow = odd && last
          const inLastRow = odd ? last : i >= fields.length - 2
          return (
            <div
              key={f.label}
              className={`px-6 sm:px-7 py-5 border-rule ${!last ? 'max-sm:border-b' : ''} ${!inLastRow ? 'sm:border-b' : ''} ${
                i % 2 === 0 && !spansRow ? 'sm:border-r' : ''
              } ${spansRow ? 'sm:col-span-2' : ''}`}
            >
              <dt className="font-mono text-[10px] tracking-[0.12em] uppercase text-ink-faint">{f.label}</dt>
              <dd className={`mt-1.5 text-ink break-words ${f.mono ? 'font-mono text-[14px]' : 'text-[15px]'}`}>{f.value}</dd>
              {f.note && <dd className="mt-1 text-[11.5px] text-ink-faint">{f.note}</dd>}
            </div>
          )
        })}
      </dl>
    </div>
  )
}
