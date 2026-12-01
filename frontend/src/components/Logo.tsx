import markUrl from '../assets/logo-mark.png'
import typeUrl from '../assets/logo-type.png'

// The logo artwork is stored as alpha masks so it takes the theme's muted
// blue-to-indigo gradient in both light and dark mode.
function MaskedArt({ src, ratio, className }: { src: string; ratio: number; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`block bg-[linear-gradient(120deg,var(--ll-logo-a),var(--ll-logo-b))] ${className ?? ''}`}
      style={{
        aspectRatio: ratio,
        maskImage: `url(${src})`,
        WebkitMaskImage: `url(${src})`,
        maskSize: 'contain',
        WebkitMaskSize: 'contain',
        maskRepeat: 'no-repeat',
        WebkitMaskRepeat: 'no-repeat',
        maskPosition: 'center',
        WebkitMaskPosition: 'center',
      }}
    />
  )
}

export function LogoMark({ className = 'w-28' }: { className?: string }) {
  return <MaskedArt src={markUrl} ratio={460 / 346} className={className} />
}

export function LogoType({ className = 'w-44' }: { className?: string }) {
  return <MaskedArt src={typeUrl} ratio={532 / 101} className={className} />
}

export default function Logo({ className = '' }: { className?: string }) {
  return (
    <div role="img" aria-label="LabLedger" className={`flex flex-col items-center gap-4 ${className}`}>
      <LogoMark className="w-[112px] sm:w-[128px]" />
      <LogoType className="w-[172px] sm:w-[196px]" />
    </div>
  )
}
