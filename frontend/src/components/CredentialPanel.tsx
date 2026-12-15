import type { VerifiedSession } from '../types/auth'
import { ArrowLeftIcon, CheckSealIcon } from './RoleIcons'

interface VerifiedReceiptProps {
  session: VerifiedSession
  onSignOut: () => void
}

export function VerifiedReceipt({ session, onSignOut }: VerifiedReceiptProps) {
  return (
    <div>
      <div className="inline-flex items-center gap-2 px-2.5 py-1 border border-pine/30 bg-pine-tint text-pine font-mono text-[10.5px] tracking-[0.1em] uppercase mb-5">
        <CheckSealIcon className="w-3.5 h-3.5" />
        <span>Verified</span>
      </div>

      <h2 className="font-serif text-[26px] leading-tight text-ink font-normal">
        {session.user?.name || session.user?.username || session.role.sampleName}
      </h2>
      <p className="mt-1 text-[13px] text-ink-muted">
        {session.user?.batchName ? `Batch ${session.user.batchName}` : session.role.sampleScope}
      </p>

      <dl className="mt-6 border-y border-rule divide-y divide-rule/75 text-[13px]">
        <div className="py-2.5 flex items-baseline justify-between gap-4">
          <dt className="font-mono text-[10.5px] uppercase tracking-[0.08em] text-ink-faint">Role</dt>
          <dd className="text-ink font-medium">{session.role.label}</dd>
        </div>
        <div className="py-2.5 flex items-baseline justify-between gap-4">
          <dt className="font-mono text-[10.5px] uppercase tracking-[0.08em] text-ink-faint">ID</dt>
          <dd className="font-mono text-[13px] text-ink">{session.identifier}</dd>
        </div>
        <div className="py-2.5 flex items-baseline justify-between gap-4">
          <dt className="font-mono text-[10.5px] uppercase tracking-[0.08em] text-ink-faint">
            Verified At
          </dt>
          <dd className="font-mono text-[11.5px] text-ink-muted">{session.verifiedAt}</dd>
        </div>
      </dl>

      <div className="mt-6 flex items-center justify-between gap-4">
        <span className="font-mono text-[11px] text-ink-faint">{session.ledgerToken}</span>
        <button
          type="button"
          onClick={onSignOut}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[12px] font-medium text-ink border border-rule-strong hover:bg-well transition-colors cursor-pointer"
        >
          <ArrowLeftIcon className="w-3.5 h-3.5" />
          <span>Switch Role</span>
        </button>
      </div>
    </div>
  )
}
