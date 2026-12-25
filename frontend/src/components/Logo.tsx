import markDarkUrl from '../assets/logo-mark-dark.png'
import typeDarkUrl from '../assets/logo-type-dark.png'
import markLightUrl from '../assets/logo-mark-light.png'
import typeLightUrl from '../assets/logo-type-light.png'
import type { ThemeMode } from './ThemeToggle'

// Rendered as plain <img> elements with pre-colorized transparent PNGs so the
// logo stays crisp and reliable across all browsers without CSS mask-image.
export function LogoMark({
  className = 'w-28',
  theme = 'dark',
}: {
  className?: string
  theme?: ThemeMode
}) {
  return (
    <img
      src={theme === 'light' ? markLightUrl : markDarkUrl}
      alt=""
      aria-hidden="true"
      width={460}
      height={346}
      draggable={false}
      className={`block h-auto select-none ${className}`}
    />
  )
}

export function LogoType({
  className = 'w-44',
  theme = 'dark',
}: {
  className?: string
  theme?: ThemeMode
}) {
  return (
    <img
      src={theme === 'light' ? typeLightUrl : typeDarkUrl}
      alt=""
      aria-hidden="true"
      width={532}
      height={101}
      draggable={false}
      className={`block h-auto select-none ${className}`}
    />
  )
}

export default function Logo({
  className = '',
  theme = 'dark',
}: {
  className?: string
  theme?: ThemeMode
}) {
  return (
    <div role="img" aria-label="LabLedger" className={`flex flex-col items-center gap-4 ${className}`}>
      <LogoMark theme={theme} className="w-[112px] sm:w-[128px]" />
      <LogoType theme={theme} className="w-[172px] sm:w-[196px]" />
    </div>
  )
}
