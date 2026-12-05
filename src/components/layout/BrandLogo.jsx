import { resolvePublicAssetUrl } from '../../utils/assets'
import { cn } from '../../utils/cn'

export const OFFICIAL_LOGO_PATH = 'images/prathambridge-logo.webp'
export const OFFICIAL_TRANSPARENT_LOGO_PATH = 'images/prathambridge-logo-transparent.webp'

export function BrandLogo({ dark = false, forceLight = false, className, imgClassName }) {
  const isDarkSurface = !forceLight && dark
  const logoSm = resolvePublicAssetUrl('images/prathambridge-logo-sm.webp')
  const logoMd = resolvePublicAssetUrl('images/prathambridge-logo-md.webp')
  const logoFull = resolvePublicAssetUrl(OFFICIAL_TRANSPARENT_LOGO_PATH)

  const imgElement = (
    <img
      src={logoSm}
      srcSet={`${logoSm} 320w, ${logoMd} 640w, ${logoFull} 960w`}
      sizes="(max-width: 640px) 78px, 96px"
      alt="PrathmBridge — World Without Limits"
      width={320}
      height={223}
      loading="eager"
      fetchPriority="high"
      decoding="async"
      className={cn(
        'block w-auto max-w-full object-contain select-none',
        isDarkSurface ? 'h-14 sm:h-16' : 'h-12 sm:h-14 lg:h-15',
        imgClassName
      )}
    />
  )

  if (isDarkSurface) {
    return (
      <span
        className={cn(
          'inline-flex items-center rounded-2xl bg-[#F7F8FA] px-3.5 py-2 shadow-[0_10px_28px_-10px_rgba(0,0,0,0.55)] ring-1 ring-white/15',
          className
        )}
      >
        {imgElement}
      </span>
    )
  }

  return <span className={cn('inline-flex items-center shrink-0', className)}>{imgElement}</span>
}
