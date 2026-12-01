import { useState, type FormEvent } from 'react'
import type { RoleConfig, VerifiedSession } from '../types/auth'
import ThemeToggle, { type ThemeMode } from '../components/ThemeToggle'
import SentenceSignIn from '../components/SentenceSignIn'
import Logo from '../components/Logo'
import { ACADEMIC_YEAR } from '../lib/dates'


interface AccessPageProps {
  theme: ThemeMode
  onToggleTheme: () => void
  session: VerifiedSession | null
  onVerified: (session: VerifiedSession) => void
  onSignOut: () => void
}

function formatLedgerTimestamp(date: Date): string {
  return date.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
}

function generateLedgerToken(role: RoleConfig): string {
  const prefix = role.shortCode.replace(/\s+/g, '').slice(0, 3)
  const suffix = Math.floor(100000 + Math.random() * 900000)
  return `LL-${prefix}-${suffix}`
}

export default function AccessPage({
  theme,
  onToggleTheme,
  session,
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
    setSelectedRole(role)
    resetForm()
  }

  function handleChangeRole() {
    setSelectedRole(null)
    resetForm()
  }

  function handleVerify(event: FormEvent) {
    event.preventDefault()
    if (!selectedRole || isVerifying) return

    const trimmedId = identifier.trim()
    if (trimmedId.length < 3) {
      setErrorMessage(`Enter a valid ${selectedRole.idLabel}.`)
      return
    }
    if (password.length < 4) {
      setErrorMessage('Enter your password (minimum 4 characters).')
      return
    }

    setErrorMessage(null)
    setIsVerifying(true)
    window.setTimeout(() => {
      setIsVerifying(false)
      onVerified({
        role: selectedRole,
        identifier: trimmedId.toUpperCase(),
        verifiedAt: formatLedgerTimestamp(new Date()),
        ledgerToken: generateLedgerToken(selectedRole),
      })
    }, 480)
  }

  function handleSignOut() {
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
      setPassword('ledger-2026')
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
            <Logo />
            <p className="mt-5 font-mono text-[10.5px] tracking-[0.16em] uppercase text-ink-faint">
              Practical Record · AY {ACADEMIC_YEAR}
            </p>
          </div>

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
