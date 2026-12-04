const DRAFT_STORAGE_PREFIX = 'pb_event_draft_v1'
const WORKSPACE_STORAGE_PREFIX = 'pb_event_workspace_v1'

function getDefaultStorage() {
  if (typeof window === 'undefined') return null
  try {
    return window.localStorage || null
  } catch {
    return null
  }
}

function safeAdminScope(adminId) {
  const clean = String(adminId || '').trim()
  return clean || 'default_admin'
}

export function getEventDraftStorageKey(adminId, scopeId = 'new') {
  const cleanScope = String(scopeId || '').trim() || 'new'
  return `${DRAFT_STORAGE_PREFIX}:${safeAdminScope(adminId)}:${cleanScope}`
}

export function getActiveEventWorkspaceKey(adminId) {
  return `${WORKSPACE_STORAGE_PREFIX}:${safeAdminScope(adminId)}`
}

function sanitizePreviewUrlForStorage(url) {
  const clean = String(url || '').trim()
  if (!clean || clean.startsWith('blob:')) return ''
  return clean
}

export function sanitizeDraftSnapshot(snapshot = {}) {
  const galleryItems = Array.isArray(snapshot.galleryItems)
    ? snapshot.galleryItems.map((item) => ({
        localKey: item.localKey,
        id: item.id || null,
        rawImageUrl: String(item.rawImageUrl || '').trim(),
        previewUrl: sanitizePreviewUrlForStorage(item.previewUrl),
        caption: String(item.caption || ''),
        isPublished: Boolean(item.isPublished),
        hadUnsavedLocalFile: Boolean(item.file || item.hadUnsavedLocalFile) && !item.rawImageUrl,
        pendingFileName:
          item.file?.name || (!item.rawImageUrl ? String(item.pendingFileName || '') : ''),
      }))
    : []

  const bannerMeta = snapshot.bannerMeta || {}
  const rawBannerUrl = String(bannerMeta.rawBannerUrl || '').trim()

  return {
    version: 1,
    draftScope: String(snapshot.draftScope || 'new'),
    supabaseEventId: snapshot.supabaseEventId || null,
    baseUpdatedAt: snapshot.baseUpdatedAt || null,
    serverSavedAt: snapshot.serverSavedAt || null,
    savedAt: snapshot.savedAt || new Date().toISOString(),
    slugTouched: Boolean(snapshot.slugTouched),
    values: snapshot.values || {},
    bannerMeta: {
      rawBannerUrl,
      bannerUrl: sanitizePreviewUrlForStorage(bannerMeta.bannerUrl),
      removeExistingBanner: Boolean(bannerMeta.removeExistingBanner),
      hadUnsavedLocalFile: Boolean(bannerMeta.hadUnsavedLocalFile) && !rawBannerUrl,
      pendingFileName: rawBannerUrl ? '' : String(bannerMeta.pendingFileName || ''),
    },
    galleryItems,
    resultItems: Array.isArray(snapshot.resultItems)
      ? snapshot.resultItems.map((r) => ({
          localKey: r.localKey,
          id: r.id || null,
          winnerName: String(r.winnerName || ''),
          position: String(r.position || ''),
          description: String(r.description || ''),
          isPublished: Boolean(r.isPublished),
        }))
      : [],
    outcomes: {
      isPublished: Boolean(snapshot.outcomes?.isPublished),
      resultsSummary: String(snapshot.outcomes?.resultsSummary || ''),
      highlights: Array.isArray(snapshot.outcomes?.highlights)
        ? snapshot.outcomes.highlights.map((h) => String(h || '')).filter(Boolean)
        : [],
      resourceLinks: Array.isArray(snapshot.outcomes?.resourceLinks)
        ? snapshot.outcomes.resourceLinks.map((l) => ({
            localKey: l.localKey,
            label: String(l.label || ''),
            url: String(l.url || ''),
          }))
        : [],
    },
  }
}

export function readEventDraft(adminId, scopeId = 'new', storage = getDefaultStorage()) {
  if (!storage) return null
  try {
    const raw = storage.getItem(getEventDraftStorageKey(adminId, scopeId))
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed || parsed.version !== 1 || !parsed.values) return null
    return parsed
  } catch {
    return null
  }
}

export function writeEventDraft(adminId, scopeId = 'new', snapshot, storage = getDefaultStorage()) {
  if (!storage) {
    return { ok: false, savedAt: null, error: 'Browser storage unavailable.' }
  }
  try {
    const clean = sanitizeDraftSnapshot({
      ...snapshot,
      draftScope: scopeId || 'new',
      savedAt: snapshot.savedAt || new Date().toISOString(),
    })
    storage.setItem(getEventDraftStorageKey(adminId, scopeId), JSON.stringify(clean))
    return { ok: true, savedAt: clean.savedAt, draft: clean }
  } catch (err) {
    return {
      ok: false,
      savedAt: null,
      error: err?.message || 'Unable to persist local draft.',
    }
  }
}

export function clearEventDraft(adminId, scopeId = 'new', storage = getDefaultStorage()) {
  if (!storage) return
  try {
    storage.removeItem(getEventDraftStorageKey(adminId, scopeId))
  } catch {
    // Ignore storage removal failures
  }
}

export function migrateEventDraftScope(
  adminId,
  fromScopeId,
  toEventId,
  snapshot,
  storage = getDefaultStorage()
) {
  if (!toEventId) return writeEventDraft(adminId, fromScopeId, snapshot, storage)
  const written = writeEventDraft(
    adminId,
    toEventId,
    {
      ...snapshot,
      draftScope: toEventId,
      supabaseEventId: toEventId,
    },
    storage
  )
  if (fromScopeId && fromScopeId !== toEventId) {
    clearEventDraft(adminId, fromScopeId, storage)
  }
  return written
}

export function readActiveEventWorkspace(adminId, storage = getDefaultStorage()) {
  if (!storage) return null
  try {
    const raw = storage.getItem(getActiveEventWorkspaceKey(adminId))
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed || !['create', 'edit'].includes(parsed.mode)) return null
    return parsed
  } catch {
    return null
  }
}

export function writeActiveEventWorkspace(
  adminId,
  workspace,
  storage = getDefaultStorage()
) {
  if (!storage || !workspace) return
  try {
    storage.setItem(
      getActiveEventWorkspaceKey(adminId),
      JSON.stringify({
        mode: workspace.mode,
        eventId: workspace.eventId || null,
        updatedAt: new Date().toISOString(),
      })
    )
  } catch {
    // Ignore storage errors
  }
}

export function clearActiveEventWorkspace(adminId, storage = getDefaultStorage()) {
  if (!storage) return
  try {
    storage.removeItem(getActiveEventWorkspaceKey(adminId))
  } catch {
    // Ignore storage errors
  }
}

function parseTimestampMs(value) {
  if (!value) return Number.NaN
  return Date.parse(value)
}

export function resolveEventRestoreSource({ localDraft, serverEvent }) {
  if (!localDraft && !serverEvent) {
    return {
      source: 'empty',
      hasNewerLocalDraft: false,
      serverWasUpdatedMoreRecently: false,
    }
  }

  if (localDraft && !serverEvent) {
    return {
      source: 'local',
      draft: localDraft,
      hasNewerLocalDraft: true,
      serverWasUpdatedMoreRecently: false,
    }
  }

  if (!localDraft && serverEvent) {
    return {
      source: 'server',
      hasNewerLocalDraft: false,
      serverWasUpdatedMoreRecently: false,
    }
  }

  const localSavedMs = parseTimestampMs(localDraft.savedAt)
  const serverSavedByUsMs = parseTimestampMs(localDraft.serverSavedAt)
  const baseMs = parseTimestampMs(localDraft.baseUpdatedAt)
  const serverUpdatedMs = parseTimestampMs(serverEvent.updatedAt)

  // If server was updated AFTER our loaded base AND AFTER our last server save AND strictly newer than local edits,
  // avoid overwriting newer server changes with an older local draft.
  if (
    !Number.isNaN(serverUpdatedMs) &&
    !Number.isNaN(baseMs) &&
    serverUpdatedMs > baseMs &&
    (Number.isNaN(serverSavedByUsMs) || serverUpdatedMs > serverSavedByUsMs) &&
    (Number.isNaN(localSavedMs) || serverUpdatedMs > localSavedMs)
  ) {
    return {
      source: 'server',
      hasNewerLocalDraft: false,
      serverWasUpdatedMoreRecently: true,
    }
  }

  // If our local edits happened after the current server updatedAt (and after serverSavedAt), restore local edits.
  const newerThanServer =
    Number.isNaN(serverUpdatedMs) || (!Number.isNaN(localSavedMs) && localSavedMs > serverUpdatedMs)
  const newerThanOwnSync =
    Number.isNaN(serverSavedByUsMs) || (!Number.isNaN(localSavedMs) && localSavedMs > serverSavedByUsMs)

  if (newerThanServer && newerThanOwnSync) {
    return {
      source: 'local',
      draft: localDraft,
      hasNewerLocalDraft: true,
      serverWasUpdatedMoreRecently: false,
    }
  }

  return {
    source: 'server',
    hasNewerLocalDraft: false,
    serverWasUpdatedMoreRecently: false,
  }
}

export function formatSavedTimeLabel(isoTimestamp) {
  if (!isoTimestamp) return ''
  const date = new Date(isoTimestamp)
  if (Number.isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
  }).format(date)
}
