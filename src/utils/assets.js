/**
 * Resolves a public-folder asset path cleanly for both root (`/`) deployments
 * and Vite-configured base paths (`import.meta.env.BASE_URL`).
 */
export function resolvePublicAssetUrl(assetPath, baseOverride) {
  const rawBase =
    baseOverride !== undefined
      ? baseOverride
      : (typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL) || '/'
  const normalizedBase = rawBase.endsWith('/') ? rawBase : `${rawBase}/`
  const cleanPath = String(assetPath || '').replace(/^\/+/, '')
  return `${normalizedBase}${cleanPath}`
}
