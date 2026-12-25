import { useState, type FormEvent } from 'react'
import { roleConfigForBackendRole, type RoleConfig, type VerifiedSession } from '../types/auth'
import { api, ApiError, setAuthToken, setPasswordChangeRequired } from '../lib/api'
import ThemeToggle, { type ThemeMode } from '../components/ThemeToggle'
import SentenceSignIn from '../components/SentenceSignIn'
import Logo from '../components/Logo'
import { ACADEMIC_YEAR } from '../lib/dates'

interface AccessPageProps {
  theme: ThemeMode
  onToggleTheme: () => void
  session: VerifiedSession | null
  notice?: string | null
  onClearNotice?: () => void
  onVerified: (session: VerifiedSession) => void
  onSignOut: () => void
}

export function formatLedgerTimestamp(date: Date): string {
  return date.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
}

export default function AccessPage({
  theme,
  onToggleTheme,
  session,
  notice,
  onClearNotice,
  onVerified,
  onSignOut,
}: AccessPageProps) {
  const [selectedRole, setSelectedRole] = useState<RoleConfig | null>(null)
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [isVerifying, setIsVerifying] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  function resetForm() {
    setIdentifier('')
    setPassword('')
    setShowPassword(false)
    setIsVerifying(false)
    setErrorMessage(null)
  }

  function handleSelectRole(role: RoleConfig) {
    onClearNotice?.()
    setSelectedRole(role)
    resetForm()
  }

  function handleChangeRole() {
    setSelectedRole(null)
    resetForm()
  }

  async function handleVerify(event: FormEvent) {
    event.preventDefault()
    if (!selectedRole || isVerifying) return

    const trimmedId = identifier.trim()
    if (!trimmedId) {
      setErrorMessage(`Enter your ${selectedRole.idLabel}.`)
      return
    }
    if (!password) {
      setErrorMessage('Enter your password.')
      return
    }

    setErrorMessage(null)
    setIsVerifying(true)
    try {
      const loginRes = await api.login({ username: trimmedId, password })
      const actualRole = roleConfigForBackendRole(loginRes.role)

      if (actualRole.id !== selectedRole.id) {
        setAuthToken(null)
        setErrorMessage(`This account has role ${loginRes.role}. Select "${actualRole.label}" above to sign in.`)
        return
      }

      setAuthToken(loginRes.accessToken)
      setPasswordChangeRequired(Boolean(loginRes.passwordChangeRequired))
      const me = await api.me()

      onVerified({
        role: actualRole,
        identifier: me.rollNo || me.facultyId || me.staffId || me.username,
        verifiedAt: formatLedgerTimestamp(new Date()),
        ledgerToken: `JWT · ${me.role}`,
        accessToken: loginRes.accessToken,
        user: me,
      })
    } catch (err) {
      setAuthToken(null)
      if (err instanceof ApiError) {
        setErrorMessage(err.message)
      } else {
        setErrorMessage(err instanceof Error ? err.message : 'Unable to reach server.')
      }
    } finally {
      setIsVerifying(false)
    }
  }

  function handleSignOut() {
    setAuthToken(null)
    onSignOut()
    setSelectedRole(null)
    resetForm()
  }

  const formProps = {
    identifier,
    password,
    showPassword,
    isVerifying,
    errorMessage,
    onIdentifierChange: (val: string) => {
      setIdentifier(val)
      if (errorMessage) setErrorMessage(null)
    },
    onPasswordChange: (val: string) => {
      setPassword(val)
      if (errorMessage) setErrorMessage(null)
    },
    onTogglePassword: () => setShowPassword((prev) => !prev),
    onChangeRole: handleChangeRole,
    onFillSample: () => {
      if (!selectedRole) return
      setIdentifier(selectedRole.sampleId)
      setPassword('')
      setErrorMessage(null)
    },
    onSubmit: handleVerify,
  }

  const step: 1 | 2 | 3 = session ? 3 : selectedRole ? 2 : 1

  return (
    <div className="min-h-screen bg-canvas text-ink transition-colors duration-200">
      <ThemeToggle theme={theme} onToggle={onToggleTheme} className="fixed top-4 right-4 z-30 backdrop-blur-sm" />

      <main className="min-h-screen page-grid flex flex-col items-center justify-center px-5 py-16">
        <div className="w-full max-w-[660px]">
          <div className="flex flex-col items-center mb-10">
            <Logo theme={theme} />
            <p className="mt-5 font-mono text-[10.5px] tracking-[0.16em] uppercase text-ink-faint">
              Practical Record · AY {ACADEMIC_YEAR}
            </p>
          </div>

          {notice && (
            <div
              role="alert"
              className="mb-5 px-4 py-3 rounded-[12px] border border-bad/40 bg-bad/10 text-bad text-[13px] flex items-center justify-between gap-3"
            >
              <span>{notice}</span>
              {onClearNotice && (
                <button
                  type="button"
                  onClick={onClearNotice}
                  className="text-[12px] underline shrink-0 cursor-pointer"
                >
                  Dismiss
                </button>
              )}
            </div>
          )}

          <div className="reveal">
            <SentenceSignIn
              step={step}
              selectedRole={selectedRole}
              session={session}
              formProps={formProps}
              onSelectRole={handleSelectRole}
              onSignOut={handleSignOut}
            />
          </div>

          <p className="mt-6 text-center text-[11.5px] text-ink-faint">
            Forgot your password? Contact your department office.
          </p>
        </div>
      </main>

    </div>
  )
}
