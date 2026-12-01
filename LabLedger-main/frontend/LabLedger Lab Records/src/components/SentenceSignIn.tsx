import type { FormEvent } from 'react'
import { ROLES, type RoleConfig, type VerifiedSession } from '../types/auth'
import { ArrowRightIcon } from './RoleIcons'
import { VerifiedReceipt } from './CredentialPanel'

export interface SignInFormState {
  identifier: string
  password: string
  showPassword: boolean
  isVerifying: boolean
  errorMessage: string | null
  onIdentifierChange: (val: string) => void
  onPasswordChange: (val: string) => void
  onTogglePassword: () => void
  onChangeRole: () => void
  onFillSample: () => void
  onSubmit: (e: FormEvent) => void
}

interface SentenceSignInProps {
  step: 1 | 2 | 3
  selectedRole: RoleConfig | null
  session: VerifiedSession | null
  formProps: SignInFormState
  onSelectRole: (role: RoleConfig) => void
  onSignOut: () => void
}

/* ------------------------------------------------------------------ */
/* Sign in by completing a typeset sentence                             */
/* ------------------------------------------------------------------ */
export default function SentenceSignIn({ step, selectedRole, session, formProps, onSelectRole, onSignOut }: SentenceSignInProps) {
  if (step === 3 && session) {
    return (
      <div className="bg-paper border border-rule p-7 sm:p-9 reveal">
        <VerifiedReceipt session={session} onSignOut={onSignOut} />
      </div>
    )
  }

  const inlineInput =
    'inline-block align-baseline mx-1 px-1 pb-0.5 bg-transparent border-b border-dashed border-rule-strong text-ink font-mono text-[17px] sm:text-[20px] tracking-[0.01em] placeholder:text-ink-faint/60 focus:outline-none focus:border-solid focus:border-pine transition-colors disabled:opacity-60'

  return (
    <form
      onSubmit={formProps.onSubmit}
      noValidate
      className="border-t border-b border-rule py-10 font-serif text-[24px] sm:text-[30px] leading-[1.75] text-ink-muted"
    >
      <p>
        I'm signing in as{' '}
        {selectedRole ? (
          <button
            type="button"
            onClick={formProps.onChangeRole}
            title="Change role"
            className="italic text-pine underline decoration-1 underline-offset-[6px] decoration-pine/40 hover:decoration-pine cursor-pointer"
          >
            {selectedRole.id === 'hod' ? 'the' : 'a'} {selectedRole.label}
          </button>
        ) : (
          ROLES.map((r, i) => (
            <span key={r.id}>
              <button
                type="button"
                onClick={() => onSelectRole(r)}
                className="text-ink underline decoration-dotted decoration-1 underline-offset-[6px] decoration-rule-strong hover:text-pine hover:decoration-pine transition-colors cursor-pointer"
              >
                {r.id === 'hod' ? 'the' : 'a'} {r.label}
                <sup className="font-mono text-[9px] ml-0.5 text-ink-faint -top-2.5 sm:-top-3.5">{r.index}</sup>
              </button>
              {i < ROLES.length - 2 ? ', ' : i === ROLES.length - 2 ? ', or ' : '.'}
            </span>
          ))
        )}
        {selectedRole && (
          <span key={selectedRole.id} className="reveal">
            {', '}my ID is
            <input
              autoFocus
              aria-label={selectedRole.idLabel}
              name="identifier"
              autoComplete="username"
              spellCheck={false}
              value={formProps.identifier}
              onChange={(e) => formProps.onIdentifierChange(e.target.value)}
              placeholder={selectedRole.idPlaceholder}
              disabled={formProps.isVerifying}
              className={`${inlineInput} w-[160px] sm:w-[190px]`}
            />
            and my password is{' '}
            <span className="whitespace-nowrap">
              <input
                aria-label="Password"
                name="password"
                type={formProps.showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={formProps.password}
                onChange={(e) => formProps.onPasswordChange(e.target.value)}
                placeholder="••••••••"
                disabled={formProps.isVerifying}
                className={`${inlineInput} w-[140px] sm:w-[170px]`}
              />
              .
            </span>
          </span>
        )}
      </p>

      {selectedRole && (
        <div className="reveal mt-8 font-sans text-[13px] leading-normal">
          {formProps.errorMessage && (
            <div role="alert" className="mb-5 px-3 py-2.5 border border-oxide/35 bg-oxide-tint text-oxide text-[12.5px]">
              {formProps.errorMessage}
            </div>
          )}
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <button
              type="submit"
              disabled={formProps.isVerifying}
              className="inline-flex items-center gap-2.5 h-11 px-6 bg-pine hover:bg-pine-hover text-pine-fg text-[13.5px] font-medium transition-colors cursor-pointer disabled:opacity-70"
            >
              {formProps.isVerifying ? 'Verifying…' : 'Verify'}
              {!formProps.isVerifying && <ArrowRightIcon className="w-4 h-4" />}
            </button>
            <button type="button" onClick={formProps.onTogglePassword} className="font-mono text-[11px] uppercase tracking-[0.08em] text-ink-muted hover:text-ink cursor-pointer">
              {formProps.showPassword ? 'Hide' : 'Show'} password
            </button>
            <button type="button" onClick={formProps.onFillSample} className="font-mono text-[11px] text-ink-faint hover:text-pine underline underline-offset-4 decoration-rule-strong cursor-pointer">
              Sample ID
            </button>
          </div>
        </div>
      )}
    </form>
  )
}
