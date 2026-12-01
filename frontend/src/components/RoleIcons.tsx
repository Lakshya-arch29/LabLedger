import type { RoleId } from '../types/auth'

interface IconProps {
  className?: string
}

export function Wordmark({ className = 'text-[22px]' }: IconProps) {
  return (
    <span className={`font-serif tracking-[-0.02em] leading-none ${className}`}>
      Lab<span className="italic">Ledger</span>
    </span>
  )
}

export function RoleIcon({ roleId, className = 'w-5 h-5' }: { roleId: RoleId; className?: string }) {
  switch (roleId) {
    case 'professor':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M4 6.5C4 5.67 4.67 5 5.5 5H11C11.55 5 12 5.45 12 6V19C12 18.45 11.55 18 11 18H5.5C4.67 18 4 17.33 4 16.5V6.5Z"
            stroke="currentColor"
            strokeWidth="1.35"
          />
          <path
            d="M20 6.5C20 5.67 19.33 5 18.5 5H13C12.45 5 12 5.45 12 6V19C12 18.45 12.45 18 13 18H18.5C19.33 18 20 17.33 20 16.5V6.5Z"
            stroke="currentColor"
            strokeWidth="1.35"
          />
          <line x1="7" y1="9" x2="9.5" y2="9" stroke="currentColor" strokeWidth="1.25" />
          <line x1="14.5" y1="9" x2="17" y2="9" stroke="currentColor" strokeWidth="1.25" />
          <line x1="14.5" y1="12.5" x2="17" y2="12.5" stroke="currentColor" strokeWidth="1.25" />
        </svg>
      )
    case 'student':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <rect x="4.5" y="4" width="15" height="16" stroke="currentColor" strokeWidth="1.35" />
          <circle cx="12" cy="9.5" r="2.25" stroke="currentColor" strokeWidth="1.35" />
          <path d="M8.25 16.25C8.9 14.7 10.3 13.75 12 13.75C13.7 13.75 15.1 14.7 15.75 16.25" stroke="currentColor" strokeWidth="1.35" />
        </svg>
      )
    case 'lab_assistant':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M9.5 4.5H14.5" stroke="currentColor" strokeWidth="1.35" />
          <path
            d="M10.5 4.5V9.5L5.75 17.7C5.3 18.48 5.86 19.5 6.76 19.5H17.24C18.14 19.5 18.7 18.48 18.25 17.7L13.5 9.5V4.5"
            stroke="currentColor"
            strokeWidth="1.35"
            strokeLinejoin="miter"
          />
          <line x1="8.2" y1="14.5" x2="15.8" y2="14.5" stroke="currentColor" strokeWidth="1.25" />
        </svg>
      )
    case 'hod':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M4.5 9.5L12 5L19.5 9.5H4.5Z" stroke="currentColor" strokeWidth="1.35" strokeLinejoin="miter" />
          <line x1="7" y1="9.5" x2="7" y2="17" stroke="currentColor" strokeWidth="1.35" />
          <line x1="12" y1="9.5" x2="12" y2="17" stroke="currentColor" strokeWidth="1.35" />
          <line x1="17" y1="9.5" x2="17" y2="17" stroke="currentColor" strokeWidth="1.35" />
          <line x1="4.5" y1="17" x2="19.5" y2="17" stroke="currentColor" strokeWidth="1.35" />
          <line x1="3.5" y1="19.5" x2="20.5" y2="19.5" stroke="currentColor" strokeWidth="1.35" />
        </svg>
      )
  }
}

export function ArrowRightIcon({ className = 'w-4 h-4' }: IconProps) {
  return (
    <svg viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
      <path d="M3 8H13M9.5 4.5L13 8L9.5 11.5" stroke="currentColor" strokeWidth="1.35" />
    </svg>
  )
}

export function ArrowLeftIcon({ className = 'w-4 h-4' }: IconProps) {
  return (
    <svg viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
      <path d="M13 8H3M6.5 4.5L3 8L6.5 11.5" stroke="currentColor" strokeWidth="1.35" />
    </svg>
  )
}

export function CheckSealIcon({ className = 'w-4 h-4' }: IconProps) {
  return (
    <svg viewBox="0 0 18 18" fill="none" className={className} aria-hidden="true">
      <rect x="2" y="2" width="14" height="14" stroke="currentColor" strokeWidth="1.35" />
      <path d="M5.5 9.2L7.8 11.5L12.6 6.5" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  )
}

export function SunIcon({ className = 'w-3.5 h-3.5' }: IconProps) {
  return (
    <svg viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
      <circle cx="8" cy="8" r="3" stroke="currentColor" strokeWidth="1.3" />
      <path
        d="M8 1.75V3.1M8 12.9V14.25M1.75 8H3.1M12.9 8H14.25M3.58 3.58L4.54 4.54M11.46 11.46L12.42 12.42M12.42 3.58L11.46 4.54M4.54 11.46L3.58 12.42"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinecap="round"
      />
    </svg>
  )
}

export function MoonIcon({ className = 'w-3.5 h-3.5' }: IconProps) {
  return (
    <svg viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
      <path
        d="M12.8 9.85A5.25 5.25 0 0 1 6.15 3.2a5.25 5.25 0 1 0 6.65 6.65Z"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function FileIcon({ className = 'w-4 h-4' }: IconProps) {
  return (
    <svg viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
      <path d="M4 1.75H9.5L12.5 4.75V14.25H4V1.75Z" stroke="currentColor" strokeWidth="1.2" />
      <path d="M9.25 1.75V5H12.5" stroke="currentColor" strokeWidth="1.2" />
      <path d="M6 8.25H10.5M6 10.5H10.5" stroke="currentColor" strokeWidth="1.1" />
    </svg>
  )
}

export function DownloadIcon({ className = 'w-4 h-4' }: IconProps) {
  return (
    <svg viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
      <path d="M8 2.5V10.5M4.75 7.25L8 10.5L11.25 7.25" stroke="currentColor" strokeWidth="1.3" />
      <path d="M2.75 13.25H13.25" stroke="currentColor" strokeWidth="1.3" />
    </svg>
  )
}

export function PollIcon({ className = 'w-4 h-4' }: IconProps) {
  return (
    <svg viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
      <path d="M2.5 3.5H9.5M2.5 8H13.5M2.5 12.5H7" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  )
}

export function AlertIcon({ className = 'w-4 h-4' }: IconProps) {
  return (
    <svg viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
      <path d="M8 1.75L14.75 13.75H1.25L8 1.75Z" stroke="currentColor" strokeWidth="1.25" strokeLinejoin="round" />
      <path d="M8 6.25V9.5" stroke="currentColor" strokeWidth="1.35" />
      <circle cx="8" cy="11.6" r="0.8" fill="currentColor" />
    </svg>
  )
}
