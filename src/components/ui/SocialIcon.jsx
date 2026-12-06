import { resolvePublicAssetUrl } from '../../utils/assets'
import { cn } from '../../utils/cn'

const SOCIAL_ICON_ASSETS = {
  instagram: 'images/instagram-logo.webp',
  youtube: 'images/youtube-logo.webp',
  linkedin: 'images/linkedin-logo.webp',
  facebook: 'images/facebook-logo.webp',
}

/**
 * Renders compressed WebP brand logos for external social profile links.
 */
export function SocialIcon({ id, className = 'h-4 w-4' }) {
  const assetPath = SOCIAL_ICON_ASSETS[id]
  if (!assetPath) return null

  return (
    <img
      src={resolvePublicAssetUrl(assetPath)}
      alt=""
      width={64}
      height={64}
      decoding="async"
      aria-hidden="true"
      className={cn('object-contain select-none', className)}
    />
  )
}
