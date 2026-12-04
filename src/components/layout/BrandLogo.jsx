import { cn } from '../../utils/cn'

export function BrandLogo({ dark = false, forceLight = false, className }) {
  const isDarkSurface = !forceLight && dark

  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <svg
        width="36"
        height="36"
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          width="40"
          height="40"
          rx="10"
          fill={isDarkSurface ? '#1E293B' : '#141A24'}
        />
        <path
          d="M8 26.5C11.5 19.5 16 15.5 20 15.5C24 15.5 28.5 19.5 32 26.5"
          stroke="#FFFFFF"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path
          d="M11 26.5H29"
          stroke="#60A5FA"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <circle cx="11" cy="26.5" r="2.2" fill="#0D9488" />
        <circle cx="29" cy="26.5" r="2.2" fill="#0D9488" />
        <circle cx="20" cy="15.5" r="2.2" fill="#FFFFFF" />
      </svg>
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            'font-display text-lg font-bold tracking-tight',
            isDarkSurface ? 'text-white' : 'text-[#141A24]'
          )}
        >
          Prathm<span className={isDarkSurface ? 'text-[#60A5FA]' : 'text-[#1A4B8C]'}>Bridge</span>
        </span>
        <span
          className={cn(
            'mt-0.5 text-[10px] font-medium uppercase tracking-wider',
            isDarkSurface ? 'text-slate-400' : 'text-[#4B5563]'
          )}
        >
          Campus to Industry
        </span>
      </span>
    </span>
  )
}
