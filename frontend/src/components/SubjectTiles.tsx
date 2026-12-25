export interface SubjectOption {
  code: string
  name: string
}

interface SubjectTilesProps {
  subjects: SubjectOption[]
  selectedCode: string
  onSelect: (code: string) => void
  emptyMessage?: string
}

export default function SubjectTiles({
  subjects,
  selectedCode,
  onSelect,
  emptyMessage = 'No subjects available.',
}: SubjectTilesProps) {
  if (subjects.length === 0) {
    return (
      <div className="rounded-[14px] border border-rule bg-paper px-5 py-6 text-[13.5px] text-ink-muted">
        {emptyMessage}
      </div>
    )
  }

  return (
    <div className="grid gap-3" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))' }}>
      {subjects.map((sub) => {
        const active = sub.code === selectedCode
        return (
          <button
            key={sub.code}
            type="button"
            aria-pressed={active}
            onClick={() => onSelect(sub.code)}
            className={`subj-tile rounded-[14px] border p-4 text-left cursor-pointer ${
              active
                ? 'border-pine bg-pine-tint'
                : 'border-rule bg-paper hover:bg-well'
            }`}
          >
            <div className={`text-[18px] font-bold tracking-[-0.02em] ${active ? 'text-pine' : 'text-ink'}`}>
              {sub.code}
            </div>
            <div className="mt-1 text-[13px] text-ink-muted">{sub.name}</div>
          </button>
        )
      })}
    </div>
  )
}
