import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertCircle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Award,
  Calendar,
  CheckCircle2,
  Clock,
  Eye,
  FileWarning,
  HelpCircle,
  ImagePlus,
  Images,
  Link2,
  Loader2,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react'
import {
  EVENT_CATEGORIES,
  EVENT_MODES,
  EVENT_STATUSES,
} from '../../constants/events'
import {
  clearActiveEventWorkspace,
  clearEventDraft,
  formatSavedTimeLabel,
  migrateEventDraftScope,
  readEventDraft,
  resolveEventRestoreSource,
  writeEventDraft,
} from '../../lib/eventDraftStorage'
import {
  getSuggestedStatusFromDates,
  slugifyEventTitle,
  toDatetimeLocalInputValue,
} from '../../lib/eventMapper'
import {
  isSafeHttpUrl,
  validateEventForm,
  validateEventImageFile,
} from '../../lib/eventValidation'
import { deleteEventById, saveEventWithDetails } from '../../services/eventsService'
import { Button } from '../ui/Button'
import { AdminNotice, AdminPanel } from './AdminPrimitives'
import {
  ADMIN_LABEL_CLASS,
  ADMIN_SECTION_TITLE_CLASS,
  adminFieldClass,
} from './adminStyles'
import { ConfirmDialog } from './ConfirmDialog'
import { EventPreviewModal } from './EventPreviewModal'
import { cn } from '../../utils/cn'

const AUTO_SAVE_DEBOUNCE_MS = 700
const JUST_NOW_DURATION_MS = 15000

function makeLocalKey(prefix = 'item') {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
}

function buildInitialValues(event) {
  if (!event) {
    return {
      title: '',
      slug: '',
      short_description: '',
      description: '',
      category: EVENT_CATEGORIES[0],
      customCategory: '',
      event_mode: 'Online',
      status: 'Draft',
      is_featured: false,
      start_date: '',
      end_date: '',
      start_time: '',
      end_time: '',
      registration_deadline: '',
      venue: '',
      online_details: '',
      eligibility: '',
      team_size: '',
      technologies: [],
      registration_url: '',
      organiser: 'PrathmBridge',
      contact_information: '',
      rules: '',
      schedule: [],
      faqs: [],
    }
  }

  const isKnownCategory = EVENT_CATEGORIES.includes(event.category)
  return {
    title: event.title || '',
    slug: event.slug || '',
    short_description: event.shortDescription || '',
    description: event.description || '',
    category: isKnownCategory ? event.category : '__custom__',
    customCategory: isKnownCategory ? '' : event.category || '',
    event_mode: event.eventMode || 'Online',
    status: event.status || 'Draft',
    is_featured: Boolean(event.isFeatured),
    start_date: event.startDate || '',
    end_date: event.endDate || '',
    start_time: event.startTime || '',
    end_time: event.endTime || '',
    registration_deadline: toDatetimeLocalInputValue(event.registrationDeadline),
    venue: event.venue || '',
    online_details: event.onlineDetails || '',
    eligibility: event.eligibility || '',
    team_size: event.teamSize || '',
    technologies: [...(event.technologies || [])],
    registration_url: event.rawRegistrationUrl || event.registrationUrl || '',
    organiser: event.organiser || '',
    contact_information: event.contactInformation || '',
    rules: event.rules || '',
    schedule: (event.schedule || []).map((item) => ({
      localKey: item.id || makeLocalKey('sched'),
      day: item.day || '',
      time: item.time || '',
      title: item.title || '',
      description: item.description || '',
    })),
    faqs: (event.faqs || []).map((item) => ({
      localKey: item.id || makeLocalKey('faq'),
      question: item.question || '',
      answer: item.answer || '',
    })),
  }
}

function buildEditorBootState({ event, adminUserId }) {
  const newScopeDraft = !event?.id ? readEventDraft(adminUserId, 'new') : null
  const scopedId = event?.id || newScopeDraft?.supabaseEventId || 'new'
  const localDraft =
    event?.id ? readEventDraft(adminUserId, event.id) : newScopeDraft

  const decision = resolveEventRestoreSource({
    localDraft,
    serverEvent: event,
  })

  if (decision.source === 'local' && decision.draft) {
    const d = decision.draft
    const defaults = buildInitialValues(null)
    return {
      scopeId: d.supabaseEventId || scopedId,
      supabaseEventId: event?.id || d.supabaseEventId || null,
      serverStatus: event?.status || (d.supabaseEventId ? 'Draft' : null),
      baseUpdatedAt: event?.updatedAt || d.baseUpdatedAt || null,
      serverSavedAt: event?.updatedAt || d.serverSavedAt || null,
      savedAt: d.savedAt || null,
      restoredNotice: event
        ? 'Restored your unsaved local draft changes from this browser.'
        : 'Restored your unsaved event draft automatically.',
      values: { ...defaults, ...d.values },
      slugTouched: Boolean(d.slugTouched || d.values?.slug),
      savedBannerPath: d.bannerMeta?.rawBannerUrl || event?.rawBannerUrl || '',
      bannerPreviewUrl: d.bannerMeta?.bannerUrl || '',
      removeExistingBanner: Boolean(d.bannerMeta?.removeExistingBanner),
      bannerMissingFileName:
        d.bannerMeta?.hadUnsavedLocalFile && !d.bannerMeta?.rawBannerUrl
          ? d.bannerMeta?.pendingFileName || 'selected banner image'
          : '',
      galleryItems: (d.galleryItems || []).map((g) => ({
        localKey: g.localKey || makeLocalKey('gal'),
        id: g.id || null,
        rawImageUrl: g.rawImageUrl || '',
        previewUrl: g.previewUrl || '',
        caption: g.caption || '',
        isPublished: Boolean(g.isPublished),
        file: null,
        hadUnsavedLocalFile: Boolean(g.hadUnsavedLocalFile && !g.rawImageUrl),
        pendingFileName: g.pendingFileName || '',
      })),
      resultItems: (d.resultItems || []).map((r) => ({
        localKey: r.localKey || makeLocalKey('res'),
        id: r.id || null,
        winnerName: r.winnerName || '',
        position: r.position || '',
        description: r.description || '',
        isPublished: Boolean(r.isPublished),
      })),
      outcomesPublished: Boolean(d.outcomes?.isPublished),
      resultsSummary: String(d.outcomes?.resultsSummary || ''),
      highlights: [...(d.outcomes?.highlights || [])],
      resourceLinks: (d.outcomes?.resourceLinks || []).map((l) => ({
        localKey: l.localKey || makeLocalKey('rlink'),
        label: l.label || '',
        url: l.url || '',
      })),
      initialSaveStatus: d.savedAt
        ? { state: 'saved', savedAt: d.savedAt, error: '' }
        : { state: 'idle', savedAt: null, error: '' },
    }
  }

  return {
    scopeId: event?.id || 'new',
    supabaseEventId: event?.id || null,
    serverStatus: event?.status || null,
    baseUpdatedAt: event?.updatedAt || null,
    serverSavedAt: event?.updatedAt || null,
    savedAt: event?.updatedAt || null,
    restoredNotice: decision.serverWasUpdatedMoreRecently
      ? 'A newer version was loaded from the server to prevent overwriting newer saved changes.'
      : '',
    values: buildInitialValues(event),
    slugTouched: Boolean(event?.slug),
    savedBannerPath: event?.rawBannerUrl || '',
    bannerPreviewUrl: event?.bannerUrl || '',
    removeExistingBanner: false,
    bannerMissingFileName: '',
    galleryItems: (event?.gallery || []).map((item) => ({
      localKey: item.id || makeLocalKey('gal'),
      id: item.id || null,
      rawImageUrl: item.rawImageUrl || '',
      previewUrl: item.imageUrl || '',
      caption: item.caption || '',
      isPublished: Boolean(item.isPublished),
      file: null,
      hadUnsavedLocalFile: false,
      pendingFileName: '',
    })),
    resultItems: (event?.results || []).map((item) => ({
      localKey: item.id || makeLocalKey('res'),
      id: item.id || null,
      winnerName: item.winnerName || '',
      position: item.position || '',
      description: item.description || '',
      isPublished: Boolean(item.isPublished),
    })),
    outcomesPublished: Boolean(event?.outcomes?.isPublished),
    resultsSummary: event?.outcomes?.resultsSummary || '',
    highlights: [...(event?.outcomes?.highlights || [])],
    resourceLinks: (event?.outcomes?.resourceLinks || []).map((link) => ({
      localKey: link.id || makeLocalKey('rlink'),
      label: link.label || '',
      url: link.url || '',
    })),
    initialSaveStatus: event?.updatedAt
      ? { state: 'saved', savedAt: event.updatedAt, error: '' }
      : { state: 'idle', savedAt: null, error: '' },
  }
}

export function EventFormEditor({
  event = null,
  adminUserId = null,
  onDraftSaved,
  onSaved,
  onDiscarded,
  onCancel,
}) {
  const [initialBoot] = useState(() => buildEditorBootState({ event, adminUserId }))

  const [supabaseEventId, setSupabaseEventId] = useState(() => initialBoot.supabaseEventId)
  const [serverStatus, setServerStatus] = useState(() => initialBoot.serverStatus)
  const [restoredNotice, setRestoredNotice] = useState(() => initialBoot.restoredNotice)

  const [values, _setValues] = useState(() => initialBoot.values)
  const [slugTouched, _setSlugTouched] = useState(() => initialBoot.slugTouched)
  const [techInput, setTechInput] = useState('')

  // Banner state
  const [bannerFile, setBannerFile] = useState(null)
  const [savedBannerPath, setSavedBannerPath] = useState(() => initialBoot.savedBannerPath)
  const [bannerPreviewUrl, setBannerPreviewUrl] = useState(() => initialBoot.bannerPreviewUrl)
  const [removeExistingBanner, setRemoveExistingBanner] = useState(
    () => initialBoot.removeExistingBanner
  )
  const [bannerMissingFileName, setBannerMissingFileName] = useState(
    () => initialBoot.bannerMissingFileName
  )

  // Gallery state
  const [galleryItems, _setGalleryItems] = useState(() => initialBoot.galleryItems)
  const [removedGalleryPaths, _setRemovedGalleryPaths] = useState([])

  // Results state
  const [resultItems, _setResultItems] = useState(() => initialBoot.resultItems)

  // Outcomes state
  const [outcomesPublished, _setOutcomesPublished] = useState(() => initialBoot.outcomesPublished)
  const [resultsSummary, _setResultsSummary] = useState(() => initialBoot.resultsSummary)
  const [highlights, _setHighlights] = useState(() => initialBoot.highlights)
  const [highlightInput, setHighlightInput] = useState('')
  const [resourceLinks, _setResourceLinks] = useState(() => initialBoot.resourceLinks)

  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [saving, setSaving] = useState(false)
  const [discarding, setDiscarding] = useState(false)
  const [discardConfirmOpen, setDiscardConfirmOpen] = useState(false)
  const [previewOpen, setPreviewOpen] = useState(false)

  const [editorVersion, setEditorVersion] = useState(0)
  const [saveIndicator, setSaveIndicator] = useState(() => initialBoot.initialSaveStatus)

  // Refs synced inside effects/handlers to avoid stale async closures & concurrent writes
  const scopeIdRef = useRef(initialBoot.scopeId)
  const supabaseEventIdRef = useRef(initialBoot.supabaseEventId)
  const serverStatusRef = useRef(initialBoot.serverStatus)
  const baseUpdatedAtRef = useRef(initialBoot.baseUpdatedAt)
  const serverSavedAtRef = useRef(initialBoot.serverSavedAt)
  const dirtyRevisionRef = useRef(0)
  const inFlightSaveRef = useRef(null)
  const latestPayloadBuilderRef = useRef(null)
  const blobUrlsRef = useRef(new Set())

  useEffect(() => {
    const activeBlobs = blobUrlsRef.current
    return () => {
      activeBlobs.forEach((url) => URL.revokeObjectURL(url))
      activeBlobs.clear()
    }
  }, [])

  const registerBlobUrl = (file) => {
    const url = URL.createObjectURL(file)
    blobUrlsRef.current.add(url)
    return url
  }

  const revokeBlobUrl = (url) => {
    if (url && blobUrlsRef.current.has(url)) {
      URL.revokeObjectURL(url)
      blobUrlsRef.current.delete(url)
    }
  }

  const markDirty = useCallback(() => {
    dirtyRevisionRef.current += 1
    setEditorVersion((v) => v + 1)
    setSaveIndicator((prev) => ({ ...prev, state: 'saving', error: '' }))
  }, [])

  const setSlugTouched = (nextVal) => {
    _setSlugTouched(nextVal)
    markDirty()
  }
  const setGalleryItems = (arg) => {
    _setGalleryItems(arg)
    markDirty()
    setErrors((prev) => {
      if (!prev.gallery) return prev
      const next = { ...prev }
      delete next.gallery
      return next
    })
  }
  const setRemovedGalleryPaths = (arg) => {
    _setRemovedGalleryPaths(arg)
  }
  const setResultItems = (arg) => {
    _setResultItems(arg)
    markDirty()
    setErrors((prev) => {
      if (!prev.results) return prev
      const next = { ...prev }
      delete next.results
      return next
    })
  }
  const setOutcomesPublished = (arg) => {
    _setOutcomesPublished(arg)
    markDirty()
  }
  const setResultsSummary = (arg) => {
    _setResultsSummary(arg)
    markDirty()
  }
  const setHighlights = (arg) => {
    _setHighlights(arg)
    markDirty()
  }
  const setResourceLinks = (arg) => {
    _setResourceLinks(arg)
    markDirty()
    setErrors((prev) => {
      if (!prev.resource_links) return prev
      const next = { ...prev }
      delete next.resource_links
      return next
    })
  }

  const resolvedCategory =
    values.category === '__custom__' ? values.customCategory.trim() : values.category

  const suggestedStatusInfo = useMemo(
    () =>
      getSuggestedStatusFromDates({
        status: values.status,
        start_date: values.start_date,
        end_date: values.end_date,
        registration_deadline: values.registration_deadline,
      }),
    [values.status, values.start_date, values.end_date, values.registration_deadline]
  )

  const updateField = (field, nextValue) => {
    _setValues((prev) => {
      const updated = { ...prev, [field]: nextValue }
      if (field === 'title' && !slugTouched) {
        updated.slug = slugifyEventTitle(nextValue)
      }
      return updated
    })
    markDirty()
    setErrors((prev) => {
      const clearCategory = field === 'customCategory' && prev.category
      if (!prev[field] && !clearCategory) return prev
      const copy = { ...prev }
      delete copy[field]
      if (clearCategory) {
        delete copy.category
      }
      return copy
    })
  }

  const handleAddTech = () => {
    const clean = techInput.trim()
    if (!clean) return
    if (!values.technologies.includes(clean)) {
      updateField('technologies', [...values.technologies, clean])
    }
    setTechInput('')
  }

  const handleRemoveTech = (tech) => {
    updateField(
      'technologies',
      values.technologies.filter((t) => t !== tech)
    )
  }

  const handleBannerSelect = (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    const check = validateEventImageFile(file)
    if (!check.valid) {
      setErrors((prev) => ({ ...prev, banner: check.error }))
      return
    }
    setErrors((prev) => {
      const next = { ...prev }
      delete next.banner
      return next
    })
    revokeBlobUrl(bannerPreviewUrl)
    setBannerFile(file)
    setRemoveExistingBanner(false)
    setBannerMissingFileName('')
    setBannerPreviewUrl(registerBlobUrl(file))
    markDirty()
  }

  const handleRemoveBanner = () => {
    revokeBlobUrl(bannerPreviewUrl)
    setBannerFile(null)
    setBannerPreviewUrl('')
    setBannerMissingFileName('')
    setRemoveExistingBanner(true)
    markDirty()
  }

  const handleReselectGalleryFile = (idx, e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    const check = validateEventImageFile(file)
    if (!check.valid) {
      setErrors((prev) => ({ ...prev, gallery: check.error }))
      return
    }
    const nextPreview = registerBlobUrl(file)
    setGalleryItems((prev) =>
      prev.map((g, i) => {
        if (i !== idx) return g
        revokeBlobUrl(g.previewUrl)
        return {
          ...g,
          file,
          previewUrl: nextPreview,
          hadUnsavedLocalFile: false,
          pendingFileName: file.name,
        }
      })
    )
  }

  const handleAddGalleryFiles = (e) => {
    const files = Array.from(e.target.files || [])
    e.target.value = ''
    if (files.length === 0) return

    for (const file of files) {
      const check = validateEventImageFile(file)
      if (!check.valid) {
        setErrors((prev) => ({ ...prev, gallery: check.error }))
        return
      }
    }

    setErrors((prev) => {
      const next = { ...prev }
      delete next.gallery
      return next
    })

    const nextItems = files.map((file) => ({
      localKey: makeLocalKey('gal'),
      id: null,
      rawImageUrl: '',
      previewUrl: registerBlobUrl(file),
      caption: '',
      isPublished: false,
      file,
      hadUnsavedLocalFile: false,
      pendingFileName: file.name,
    }))

    setGalleryItems((prev) => [...prev, ...nextItems])
  }

  const moveItem = (setter, index, delta) => {
    setter((prev) => {
      const nextIdx = index + delta
      if (nextIdx < 0 || nextIdx >= prev.length) return prev
      const copy = [...prev]
      const [moved] = copy.splice(index, 1)
      copy.splice(nextIdx, 0, moved)
      return copy
    })
  }

  const handleAddHighlight = () => {
    const clean = highlightInput.trim()
    if (!clean) return
    setHighlights((prev) => [...prev, clean])
    setHighlightInput('')
  }

  const buildSnapshotObject = useCallback(
    (overrides = {}) => ({
      draftScope: overrides.draftScope || scopeIdRef.current,
      supabaseEventId:
        overrides.supabaseEventId !== undefined
          ? overrides.supabaseEventId
          : supabaseEventIdRef.current,
      baseUpdatedAt:
        overrides.baseUpdatedAt !== undefined
          ? overrides.baseUpdatedAt
          : baseUpdatedAtRef.current,
      serverSavedAt:
        overrides.serverSavedAt !== undefined
          ? overrides.serverSavedAt
          : serverSavedAtRef.current,
      savedAt: overrides.savedAt || new Date().toISOString(),
      slugTouched,
      values,
      bannerMeta: {
        rawBannerUrl: removeExistingBanner ? '' : savedBannerPath,
        bannerUrl: bannerPreviewUrl,
        removeExistingBanner,
        hadUnsavedLocalFile: Boolean(bannerFile || bannerMissingFileName),
        pendingFileName: bannerFile?.name || bannerMissingFileName || '',
      },
      galleryItems: galleryItems.map((g) => ({
        localKey: g.localKey,
        id: g.id || null,
        rawImageUrl: g.rawImageUrl || '',
        previewUrl: g.previewUrl || '',
        caption: g.caption || '',
        isPublished: Boolean(g.isPublished),
        file: g.file || null,
        hadUnsavedLocalFile: Boolean(g.file || g.hadUnsavedLocalFile),
        pendingFileName: g.file?.name || g.pendingFileName || '',
      })),
      resultItems,
      outcomes: {
        isPublished: outcomesPublished,
        resultsSummary,
        highlights,
        resourceLinks,
      },
    }),
    [
      slugTouched,
      values,
      savedBannerPath,
      bannerPreviewUrl,
      removeExistingBanner,
      bannerFile,
      bannerMissingFileName,
      galleryItems,
      resultItems,
      outcomesPublished,
      resultsSummary,
      highlights,
      resourceLinks,
    ]
  )

  const buildCleanedSaveInput = useCallback(
    (statusOverride = null) => {
      const targetStatus = statusOverride || values.status || 'Draft'

      const cleanedSchedule = values.schedule
        .map((s) => ({
          day: s.day.trim(),
          time: s.time.trim(),
          title: s.title.trim(),
          description: s.description.trim(),
        }))
        .filter((s) => s.day || s.time || s.title || s.description)

      const cleanedFaqs = values.faqs
        .map((f) => ({
          question: f.question.trim(),
          answer: f.answer.trim(),
        }))
        .filter((f) => f.question || f.answer)

      const cleanedResults = resultItems
        .map((r) => ({
          id: r.id,
          winner_name: r.winnerName.trim(),
          position: r.position.trim(),
          description: r.description.trim(),
          isPublished: r.isPublished,
        }))
        .filter((r) => r.winner_name || r.position || r.description)

      const cleanedResources = resourceLinks
        .map((l) => ({
          label: l.label.trim(),
          url: l.url.trim(),
        }))
        .filter((l) => l.label || l.url)

      const payload = {
        title: values.title,
        slug: values.slug || slugifyEventTitle(values.title),
        short_description: values.short_description,
        description: values.description,
        category: resolvedCategory,
        banner_url: removeExistingBanner ? '' : savedBannerPath,
        event_mode: values.event_mode,
        status: targetStatus,
        is_featured: values.is_featured,
        start_date: values.start_date,
        end_date: values.end_date,
        start_time: values.start_time,
        end_time: values.end_time,
        registration_deadline: values.registration_deadline,
        venue: values.venue,
        online_details: values.online_details,
        eligibility: values.eligibility,
        team_size: values.team_size,
        technologies: values.technologies,
        registration_url: values.registration_url,
        organiser: values.organiser,
        contact_information: values.contact_information,
        rules: values.rules,
        schedule: cleanedSchedule,
        faqs: cleanedFaqs,
        results: cleanedResults,
        resource_links: cleanedResources,
      }

      return { payload, cleanedResults, cleanedResources }
    },
    [
      values,
      resolvedCategory,
      removeExistingBanner,
      savedBannerPath,
      resultItems,
      resourceLinks,
    ]
  )

  useEffect(() => {
    latestPayloadBuilderRef.current = {
      buildSnapshotObject,
      buildCleanedSaveInput,
      isServerDraft: serverStatus === 'Draft',
      currentValuesStatus: values.status,
      galleryItems,
      highlights,
      resultsSummary,
      outcomesPublished,
      bannerFile,
      removeExistingBanner,
      savedBannerPath,
      removedGalleryPaths,
    }
  }, [
    buildSnapshotObject,
    buildCleanedSaveInput,
    serverStatus,
    values.status,
    galleryItems,
    highlights,
    resultsSummary,
    outcomesPublished,
    bannerFile,
    removeExistingBanner,
    savedBannerPath,
    removedGalleryPaths,
  ])

  const executeSerializedSave = useCallback(
    async ({ mode = 'draft', background = false } = {}) => {
      if (inFlightSaveRef.current) {
        try {
          await inFlightSaveRef.current
        } catch {
          // Proceed cleanly after previous save finishes
        }
      }

      const builder = latestPayloadBuilderRef.current
      if (!builder) return null

      const currentTargetStatus =
        mode === 'draft'
          ? 'Draft'
          : builder.currentValuesStatus === 'Draft'
            ? 'Upcoming'
            : builder.currentValuesStatus
      const isDraftSave = mode === 'draft'

      const snapBannerFile = builder.bannerFile
      const snapRemoveExistingBanner = builder.removeExistingBanner
      const snapSavedBannerPath = builder.savedBannerPath
      const snapGalleryItems = builder.galleryItems.filter(
        (g) => Boolean(g.rawImageUrl || g.file)
      )
      const snapRemovedGalleryPaths = [...builder.removedGalleryPaths]
      const snapHighlights = builder.highlights
      const snapResultsSummary = builder.resultsSummary
      const snapOutcomesPublished = builder.outcomesPublished

      const { payload, cleanedResults, cleanedResources } =
        builder.buildCleanedSaveInput(currentTargetStatus)

      const validation = validateEventForm(payload, { isDraft: isDraftSave })
      if (!validation.valid) {
        if (!background) {
          setErrors(validation.errors)
          setSubmitError(
            isDraftSave
              ? 'Please fix the highlighted draft field errors before saving.'
              : 'Please complete all required event details before publishing.'
          )
        }
        return null
      }

      const startRevision = dirtyRevisionRef.current
      if (!background) {
        setSaving(true)
        setSubmitError('')
      }
      setSaveIndicator((prev) => ({ ...prev, state: 'saving', error: '' }))

      const runPromise = (async () => {
        const previousId = supabaseEventIdRef.current
        const saved = await saveEventWithDetails({
          eventId: previousId,
          adminUserId,
          expectedUpdatedAt: baseUpdatedAtRef.current,
          payload,
          galleryItems: snapGalleryItems,
          resultItems: cleanedResults,
          outcomes: {
            highlights: snapHighlights,
            resultsSummary: snapResultsSummary,
            resourceLinks: cleanedResources,
            isPublished: snapOutcomesPublished,
          },
          bannerFile: snapBannerFile,
          removeExistingBanner: snapRemoveExistingBanner,
          previousBannerPath: snapSavedBannerPath,
          removedGalleryPaths: snapRemovedGalleryPaths,
        })

        baseUpdatedAtRef.current = saved.updatedAt
        serverSavedAtRef.current = saved.updatedAt
        supabaseEventIdRef.current = saved.id
        serverStatusRef.current = saved.status
        setSupabaseEventId(saved.id)
        setServerStatus(saved.status)

        const latestAfterSave = latestPayloadBuilderRef.current

        // Reconcile uploaded banner state only if user did not change banner during upload
        if (
          (snapBannerFile || snapRemoveExistingBanner || saved.rawBannerUrl !== snapSavedBannerPath) &&
          latestAfterSave?.bannerFile === snapBannerFile &&
          latestAfterSave?.removeExistingBanner === snapRemoveExistingBanner
        ) {
          setBannerPreviewUrl((prevUrl) => {
            if (prevUrl && prevUrl !== saved.bannerUrl) {
              revokeBlobUrl(prevUrl)
            }
            return saved.bannerUrl || ''
          })
          setBannerFile(null)
          setRemoveExistingBanner(false)
          setBannerMissingFileName('')
          setSavedBannerPath(saved.rawBannerUrl || '')
        }

        if (snapGalleryItems.some((g) => g.file) || snapRemovedGalleryPaths.length > 0) {
          const uploadedByIndex = saved.gallery || []
          const savedMapByRawOrIndex = new Map()
          snapGalleryItems.forEach((orig, idx) => {
            if (uploadedByIndex[idx]) {
              savedMapByRawOrIndex.set(orig.localKey, uploadedByIndex[idx])
            }
          })

          _setGalleryItems((prev) =>
            prev.map((item) => {
              const orig = snapGalleryItems.find((g) => g.localKey === item.localKey)
              const uploaded = savedMapByRawOrIndex.get(item.localKey)
              if (!orig || !uploaded || item.file !== orig.file) {
                return item
              }
              if (item.previewUrl && item.previewUrl !== uploaded.imageUrl) {
                revokeBlobUrl(item.previewUrl)
              }
              return {
                ...item,
                localKey: uploaded.id || item.localKey,
                id: uploaded.id || item.id,
                rawImageUrl: uploaded.rawImageUrl || '',
                previewUrl: uploaded.imageUrl || '',
                file: null,
                hadUnsavedLocalFile: false,
                pendingFileName: '',
              }
            })
          )
          _setRemovedGalleryPaths((prev) =>
            prev.filter((path) => !snapRemovedGalleryPaths.includes(path))
          )
        }

        if (!isDraftSave) {
          clearEventDraft(adminUserId, 'new')
          clearEventDraft(adminUserId, saved.id)
          if (previousId && previousId !== saved.id) {
            clearEventDraft(adminUserId, previousId)
          }
          clearActiveEventWorkspace(adminUserId)
          setSaveIndicator({ state: 'just_now', savedAt: saved.updatedAt, error: '' })
          onSaved?.(saved, Boolean(previousId))
          return saved
        }

        const stillClean = dirtyRevisionRef.current === startRevision
        const latestSnapshot = (latestAfterSave?.buildSnapshotObject || buildSnapshotObject)({
          draftScope: saved.id,
          supabaseEventId: saved.id,
          baseUpdatedAt: saved.updatedAt,
          serverSavedAt: saved.updatedAt,
          savedAt: stillClean ? saved.updatedAt : new Date().toISOString(),
        })
        if (latestAfterSave?.bannerFile === snapBannerFile) {
          latestSnapshot.bannerMeta.rawBannerUrl = saved.rawBannerUrl || ''
          latestSnapshot.bannerMeta.bannerUrl = saved.bannerUrl || ''
          latestSnapshot.bannerMeta.hadUnsavedLocalFile = false
          latestSnapshot.bannerMeta.pendingFileName = ''
        }

        migrateEventDraftScope(adminUserId, scopeIdRef.current, saved.id, latestSnapshot)
        scopeIdRef.current = saved.id

        _setValues((prev) => ({
          ...prev,
          status: 'Draft',
          ...(stillClean ? { title: saved.title, slug: saved.slug } : {}),
        }))

        setSaveIndicator({ state: 'just_now', savedAt: saved.updatedAt, error: '' })
        onDraftSaved?.(saved, Boolean(previousId))
        return saved
      })()

      inFlightSaveRef.current = runPromise
      try {
        return await runPromise
      } catch (err) {
        const message = err?.message || 'Unable to save event changes right now.'
        setSaveIndicator((prev) => ({
          ...prev,
          state: 'error',
          error: message,
        }))
        if (!background) {
          setSubmitError(message)
        }
        return null
      } finally {
        if (inFlightSaveRef.current === runPromise) {
          inFlightSaveRef.current = null
        }
        if (!background) {
          setSaving(false)
        }
      }
    },
    [adminUserId, buildSnapshotObject, onDraftSaved, onSaved]
  )

  // Debounced auto-save when user edits fields
  useEffect(() => {
    if (editorVersion === 0) return undefined

    const timer = setTimeout(async () => {
      const builder = latestPayloadBuilderRef.current
      if (!builder) return

      const snapshot = builder.buildSnapshotObject()
      const localResult = writeEventDraft(adminUserId, scopeIdRef.current, snapshot)
      if (!localResult.ok) {
        setSaveIndicator((prev) => ({
          ...prev,
          state: 'error',
          error: localResult.error || 'Local draft save failed.',
        }))
        return
      }

      const canBackgroundSyncDraft =
        Boolean(supabaseEventIdRef.current) &&
        serverStatusRef.current === 'Draft' &&
        builder.currentValuesStatus === 'Draft'

      if (canBackgroundSyncDraft) {
        await executeSerializedSave({ mode: 'draft', background: true })
      } else {
        setSaveIndicator({ state: 'just_now', savedAt: localResult.savedAt, error: '' })
      }
    }, AUTO_SAVE_DEBOUNCE_MS)

    return () => clearTimeout(timer)
  }, [editorVersion, adminUserId, executeSerializedSave])

  // Synchronously flush pending edits to localStorage on tab hide / page close
  useEffect(() => {
    const flushNow = () => {
      if (dirtyRevisionRef.current === 0 || !latestPayloadBuilderRef.current) return
      const snap = latestPayloadBuilderRef.current.buildSnapshotObject()
      writeEventDraft(adminUserId, scopeIdRef.current, snap)
    }

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        flushNow()
      }
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)
    window.addEventListener('beforeunload', flushNow)
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      window.removeEventListener('beforeunload', flushNow)
    }
  }, [adminUserId])

  // Auto-transition "Saved just now" -> "Last saved at [time]"
  useEffect(() => {
    if (saveIndicator.state !== 'just_now') return undefined
    const timer = setTimeout(() => {
      setSaveIndicator((prev) =>
        prev.state === 'just_now' ? { ...prev, state: 'saved' } : prev
      )
    }, JUST_NOW_DURATION_MS)
    return () => clearTimeout(timer)
  }, [saveIndicator.state])

  const buildPreviewEventObject = () => {
    let parsedDeadlineIso = ''
    if (values.registration_deadline) {
      const d = new Date(values.registration_deadline)
      if (!Number.isNaN(d.getTime())) {
        parsedDeadlineIso = d.toISOString()
      }
    }

    const rawRegUrl = values.registration_url.trim()
    return {
      id: supabaseEventId || 'preview',
      title: values.title.trim() || 'Untitled Event',
      slug: slugifyEventTitle(values.slug || values.title) || 'event-preview',
      shortDescription:
        values.short_description.trim() || 'Short summary will appear here once added.',
      description: values.description.trim() || 'Full event details preview.',
      category: resolvedCategory || 'Hackathon',
      bannerUrl: bannerPreviewUrl || '',
      startDate: values.start_date || '',
      endDate: values.end_date || '',
      startTime: values.start_time || '',
      endTime: values.end_time || '',
      registrationDeadline: parsedDeadlineIso,
      venue: values.venue.trim(),
      onlineDetails: values.online_details.trim(),
      eventMode: values.event_mode,
      eligibility: values.eligibility.trim(),
      teamSize: values.team_size.trim(),
      technologies: values.technologies,
      registrationUrl: isSafeHttpUrl(rawRegUrl) ? rawRegUrl : '',
      organiser: values.organiser.trim(),
      contactInformation: values.contact_information.trim(),
      rules: values.rules.trim(),
      schedule: values.schedule
        .filter((s) => s.title.trim())
        .map((s) => ({
          id: s.localKey,
          day: s.day.trim(),
          time: s.time.trim(),
          title: s.title.trim(),
          description: s.description.trim(),
        })),
      faqs: values.faqs
        .filter((f) => f.question.trim() && f.answer.trim())
        .map((f) => ({
          id: f.localKey,
          question: f.question.trim(),
          answer: f.answer.trim(),
        })),
      isFeatured: values.is_featured,
      status: values.status,
      gallery: galleryItems.map((g, idx) => ({
        id: g.localKey,
        imageUrl: g.previewUrl,
        caption: g.caption,
        displayOrder: idx + 1,
        isPublished: g.isPublished,
      })),
      results: resultItems.map((r, idx) => ({
        id: r.localKey,
        winnerName: r.winnerName,
        position: r.position,
        description: r.description,
        displayOrder: idx + 1,
        isPublished: r.isPublished,
      })),
      outcomes: {
        isPublished: outcomesPublished,
        highlights,
        resultsSummary: resultsSummary.trim(),
        resourceLinks: resourceLinks.filter(
          (l) => l.label.trim() && isSafeHttpUrl(l.url.trim())
        ),
      },
    }
  }

  const handleSaveDraftClick = async () => {
    await executeSerializedSave({ mode: 'draft', background: false })
  }

  const handleRetrySave = async () => {
    const snap = buildSnapshotObject()
    writeEventDraft(adminUserId, scopeIdRef.current, snap)
    await executeSerializedSave({ mode: 'draft', background: false })
  }

  const handlePublishSubmit = async (e) => {
    e.preventDefault()
    await executeSerializedSave({ mode: 'publish', background: false })
  }

  const handleDiscardConfirmed = async () => {
    setDiscarding(true)
    setSubmitError('')
    try {
      const targetId = supabaseEventIdRef.current
      const isServerDraft = serverStatusRef.current === 'Draft'

      if (targetId && isServerDraft) {
        await deleteEventById({
          id: targetId,
          rawBannerUrl: savedBannerPath,
          gallery: [
            ...galleryItems.map((g) => ({ rawImageUrl: g.rawImageUrl })),
            ...removedGalleryPaths.map((p) => ({ rawImageUrl: p })),
          ],
        })
      }

      clearEventDraft(adminUserId, 'new')
      if (targetId) clearEventDraft(adminUserId, targetId)
      if (scopeIdRef.current) clearEventDraft(adminUserId, scopeIdRef.current)
      clearActiveEventWorkspace(adminUserId)

      setDiscardConfirmOpen(false)
      onDiscarded?.(
        targetId && isServerDraft ? targetId : null,
        values.title.trim() || 'Untitled Draft'
      )
    } catch (err) {
      setSubmitError(err?.message || 'Unable to discard draft right now.')
      setDiscardConfirmOpen(false)
    } finally {
      setDiscarding(false)
    }
  }

  const renderSaveIndicator = () => {
    if (saveIndicator.state === 'saving') {
      return (
        <span
          aria-live="polite"
          className="inline-flex items-center gap-1.5 rounded-full border border-[var(--pb-brand-border)] bg-[var(--pb-brand-tint)] px-3 py-1 text-xs font-medium text-[var(--pb-brand-text)]"
        >
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
          Saving...
        </span>
      )
    }
    if (saveIndicator.state === 'just_now') {
      return (
        <span
          aria-live="polite"
          className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700"
        >
          <CheckCircle2 className="h-3.5 w-3.5" />
          Saved just now
        </span>
      )
    }
    if (saveIndicator.state === 'error') {
      return (
        <button
          type="button"
          onClick={handleRetrySave}
          title={saveIndicator.error || 'Click to retry saving'}
          className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 cursor-pointer"
        >
          <AlertCircle className="h-3.5 w-3.5" />
          Save failed – Retry
        </button>
      )
    }
    if (saveIndicator.state === 'saved' && saveIndicator.savedAt) {
      return (
        <span
          aria-live="polite"
          className="inline-flex items-center gap-1.5 rounded-full border border-[var(--pb-border)] bg-[var(--pb-card-subtle)] px-3 py-1 text-xs font-medium text-[var(--pb-muted)]"
        >
          <Clock className="h-3.5 w-3.5 text-[var(--pb-brand-text)]" />
          Last saved at {formatSavedTimeLabel(saveIndicator.savedAt)}
        </span>
      )
    }
    return null
  }

  const isLivePublishedRow = Boolean(serverStatus && serverStatus !== 'Draft')
  const publishButtonLabel = isLivePublishedRow ? 'Update & Publish' : 'Publish Event'
  const fieldErrorClass = 'mt-1 text-xs text-[#DC2626]'
  const nestedInputClass =
    'w-full min-w-0 rounded-xl border border-[var(--pb-border-strong)] bg-[var(--pb-card)] px-3 py-2 text-xs text-[var(--pb-ink)] placeholder:text-[var(--pb-muted-soft)] focus:border-[var(--pb-brand-text)] focus:ring-2 focus:ring-[var(--pb-brand-text)]/20'

  return (
    <div className="space-y-6">
      {/* Top Action Header */}
      <AdminPanel className="flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6">
        <div className="flex min-w-0 flex-1 items-center gap-3.5">
          <button
            type="button"
            onClick={onCancel}
            aria-label="Back to events"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--pb-border-strong)] bg-[var(--pb-card-subtle)] text-[var(--pb-ink)] transition-colors hover:border-[var(--pb-brand-text)] hover:text-[var(--pb-brand-text)] cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className={cn(ADMIN_SECTION_TITLE_CLASS, 'break-words')}>
                {supabaseEventId
                  ? `Edit Event: ${values.title.trim() || 'Untitled Draft'}`
                  : 'Create New Event'}
              </h2>
              {renderSaveIndicator()}
            </div>
            <p className="text-xs text-[var(--pb-muted)]">
              Configure schedule, registration links, banner media, and post-event results.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            onClick={() => setPreviewOpen(true)}
            disabled={saving || discarding}
            variant="secondary"
            size="sm"
            className="rounded-full"
          >
            <Eye className="h-3.5 w-3.5 text-[var(--pb-brand-text)]" />
            <span>Preview</span>
          </Button>

          <Button
            type="button"
            onClick={handleSaveDraftClick}
            disabled={saving || discarding}
            variant="secondary"
            size="sm"
            className="rounded-full"
          >
            <Save className="h-3.5 w-3.5 text-[var(--pb-brand-text)]" />
            <span>Save Draft</span>
          </Button>

          <button
            type="button"
            onClick={() => setDiscardConfirmOpen(true)}
            disabled={saving || discarding}
            className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-50 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Discard Draft
          </button>
        </div>
      </AdminPanel>

      <AdminNotice
        type="info"
        message={restoredNotice}
        onDismiss={() => setRestoredNotice('')}
      />

      {suggestedStatusInfo && (
        <AdminNotice
          type="info"
          message={
            <span className="inline-flex items-start gap-2">
              <Sparkles
                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--pb-brand-text)]"
                aria-hidden="true"
              />
              <span>
                <strong>Date Advisory:</strong> {suggestedStatusInfo.reason} Suggested status:{' '}
                <strong>{suggestedStatusInfo.suggestedStatus}</strong>. Your selection stays manual
                unless you apply it.
              </span>
            </span>
          }
          action={
            <Button
              type="button"
              onClick={() => updateField('status', suggestedStatusInfo.suggestedStatus)}
              variant="primary"
              size="sm"
              className="rounded-full"
            >
              Set to {suggestedStatusInfo.suggestedStatus}
            </Button>
          }
        />
      )}

      <AdminNotice type="error" message={submitError} onDismiss={() => setSubmitError('')} />

      <form onSubmit={handlePublishSubmit} noValidate className="space-y-6">
        {/* Section 1: Basic Info */}
        <AdminPanel className="p-6">
          <h3 className={ADMIN_SECTION_TITLE_CLASS}>1. Core Event Details</h3>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="event-title" className={ADMIN_LABEL_CLASS}>
                Event Title <span className="text-[#DC2626]">*</span>
              </label>
              <input
                id="event-title"
                type="text"
                value={values.title}
                onChange={(e) => updateField('title', e.target.value)}
                placeholder="e.g., PrathmBridge AI Innovation Hackathon 2026"
                aria-invalid={Boolean(errors.title)}
                aria-describedby={errors.title ? 'event-title-error' : undefined}
                className={adminFieldClass(errors.title)}
              />
              {errors.title && (
                <p id="event-title-error" role="alert" className={fieldErrorClass}>
                  {errors.title}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="event-slug" className={ADMIN_LABEL_CLASS}>
                URL Slug <span className="text-[#DC2626]">*</span>
              </label>
              <input
                id="event-slug"
                type="text"
                value={values.slug}
                onChange={(e) => {
                  setSlugTouched(true)
                  updateField('slug', e.target.value)
                }}
                placeholder="ai-innovation-hackathon-2026"
                aria-invalid={Boolean(errors.slug)}
                aria-describedby={errors.slug ? 'event-slug-error' : undefined}
                className={adminFieldClass(errors.slug, 'font-mono text-xs')}
              />
              <p className="mt-1 break-all text-xs text-[var(--pb-muted-soft)]">
                Public URL: /events/{slugifyEventTitle(values.slug || values.title) || 'event-slug'}
              </p>
              {errors.slug && (
                <p id="event-slug-error" role="alert" className={fieldErrorClass}>
                  {errors.slug}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="event-category" className={ADMIN_LABEL_CLASS}>
                Event Category <span className="text-[#DC2626]">*</span>
              </label>
              <select
                id="event-category"
                value={values.category}
                onChange={(e) => updateField('category', e.target.value)}
                aria-invalid={Boolean(errors.category)}
                aria-describedby={errors.category ? 'event-category-error' : undefined}
                className={adminFieldClass(errors.category)}
              >
                {EVENT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
                <option value="__custom__">Other / Custom Category...</option>
              </select>
              {values.category === '__custom__' && (
                <input
                  id="event-custom-category"
                  type="text"
                  aria-label="Custom category name"
                  value={values.customCategory}
                  onChange={(e) => updateField('customCategory', e.target.value)}
                  placeholder="Enter custom category (e.g., Robotics Sprint)"
                  className={adminFieldClass(false, 'mt-2')}
                />
              )}
              {errors.category && (
                <p id="event-category-error" role="alert" className={fieldErrorClass}>
                  {errors.category}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="event-mode" className={ADMIN_LABEL_CLASS}>
                  Event Mode
                </label>
                <select
                  id="event-mode"
                  value={values.event_mode}
                  onChange={(e) => updateField('event_mode', e.target.value)}
                  className={adminFieldClass(false)}
                >
                  {EVENT_MODES.map((mode) => (
                    <option key={mode} value={mode}>
                      {mode}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="event-status" className={ADMIN_LABEL_CLASS}>
                  Status
                </label>
                <select
                  id="event-status"
                  value={values.status}
                  onChange={(e) => updateField('status', e.target.value)}
                  className={adminFieldClass(false)}
                >
                  {EVENT_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="inline-flex items-center gap-2.5 rounded-xl border border-[var(--pb-border)] bg-[var(--pb-card-subtle)] px-4 py-2.5 text-xs font-semibold text-[var(--pb-ink)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={values.is_featured}
                  onChange={(e) => updateField('is_featured', e.target.checked)}
                  className="h-4 w-4 rounded border-[var(--pb-border-strong)] accent-[var(--pb-brand-text)]"
                />
                Feature this event prominently in the Featured Events spotlight section
              </label>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="event-short-desc" className={ADMIN_LABEL_CLASS}>
                Short Description <span className="text-[#DC2626]">*</span>
              </label>
              <textarea
                id="event-short-desc"
                rows={2}
                value={values.short_description}
                onChange={(e) => updateField('short_description', e.target.value)}
                placeholder="Brief summary displayed on event listing cards (max 500 characters)."
                aria-invalid={Boolean(errors.short_description)}
                aria-describedby={errors.short_description ? 'event-short-desc-error' : undefined}
                className={adminFieldClass(errors.short_description)}
              />
              {errors.short_description && (
                <p id="event-short-desc-error" role="alert" className={fieldErrorClass}>
                  {errors.short_description}
                </p>
              )}
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="event-full-desc" className={ADMIN_LABEL_CLASS}>
                Full Description <span className="text-[#DC2626]">*</span>
              </label>
              <textarea
                id="event-full-desc"
                rows={5}
                value={values.description}
                onChange={(e) => updateField('description', e.target.value)}
                placeholder="Complete overview, challenge themes, expected outcomes, and structure."
                aria-invalid={Boolean(errors.description)}
                aria-describedby={errors.description ? 'event-full-desc-error' : undefined}
                className={adminFieldClass(errors.description)}
              />
              {errors.description && (
                <p id="event-full-desc-error" role="alert" className={fieldErrorClass}>
                  {errors.description}
                </p>
              )}
            </div>
          </div>
        </AdminPanel>

        {/* Section 2: Dates, Logistics & Registration */}
        <AdminPanel className="p-6">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-[var(--pb-brand-text)]" strokeWidth={1.75} aria-hidden="true" />
            <h3 className={ADMIN_SECTION_TITLE_CLASS}>
              2. Schedule Dates, Venue &amp; Registration
            </h3>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label htmlFor="event-start-date" className={ADMIN_LABEL_CLASS}>
                Start Date <span className="text-[#DC2626]">*</span>
              </label>
              <input
                id="event-start-date"
                type="date"
                value={values.start_date}
                onChange={(e) => updateField('start_date', e.target.value)}
                aria-invalid={Boolean(errors.start_date)}
                aria-describedby={errors.start_date ? 'event-start-date-error' : undefined}
                className={adminFieldClass(errors.start_date, 'min-w-0')}
              />
              {errors.start_date && (
                <p id="event-start-date-error" role="alert" className={fieldErrorClass}>
                  {errors.start_date}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="event-end-date" className={ADMIN_LABEL_CLASS}>
                End Date (optional)
              </label>
              <input
                id="event-end-date"
                type="date"
                value={values.end_date}
                onChange={(e) => updateField('end_date', e.target.value)}
                aria-invalid={Boolean(errors.end_date)}
                aria-describedby={errors.end_date ? 'event-end-date-error' : undefined}
                className={adminFieldClass(errors.end_date, 'min-w-0')}
              />
              {errors.end_date && (
                <p id="event-end-date-error" role="alert" className={fieldErrorClass}>
                  {errors.end_date}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="event-reg-deadline" className={ADMIN_LABEL_CLASS}>
                Registration Deadline
              </label>
              <input
                id="event-reg-deadline"
                type="datetime-local"
                value={values.registration_deadline}
                onChange={(e) => updateField('registration_deadline', e.target.value)}
                aria-invalid={Boolean(errors.registration_deadline)}
                aria-describedby={errors.registration_deadline ? 'event-reg-deadline-error' : undefined}
                className={adminFieldClass(errors.registration_deadline, 'min-w-0')}
              />
              {errors.registration_deadline && (
                <p id="event-reg-deadline-error" role="alert" className={fieldErrorClass}>
                  {errors.registration_deadline}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="event-start-time" className={ADMIN_LABEL_CLASS}>
                Start Time
              </label>
              <input
                id="event-start-time"
                type="time"
                value={values.start_time}
                onChange={(e) => updateField('start_time', e.target.value)}
                aria-invalid={Boolean(errors.start_time)}
                className={adminFieldClass(errors.start_time, 'min-w-0')}
              />
              {errors.start_time && (
                <p role="alert" className={fieldErrorClass}>
                  {errors.start_time}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="event-end-time" className={ADMIN_LABEL_CLASS}>
                End Time
              </label>
              <input
                id="event-end-time"
                type="time"
                value={values.end_time}
                onChange={(e) => updateField('end_time', e.target.value)}
                aria-invalid={Boolean(errors.end_time)}
                className={adminFieldClass(errors.end_time, 'min-w-0')}
              />
              {errors.end_time && (
                <p role="alert" className={fieldErrorClass}>
                  {errors.end_time}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="event-team-size" className={ADMIN_LABEL_CLASS}>
                Team Size
              </label>
              <input
                id="event-team-size"
                type="text"
                value={values.team_size}
                onChange={(e) => updateField('team_size', e.target.value)}
                placeholder="e.g., Individual or 2–4 members"
                className={adminFieldClass(false)}
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-3">
              <label htmlFor="event-reg-url" className={ADMIN_LABEL_CLASS}>
                Registration URL (https://...)
              </label>
              <input
                id="event-reg-url"
                type="url"
                value={values.registration_url}
                onChange={(e) => updateField('registration_url', e.target.value)}
                placeholder="https://forms.example.com/hackathon-registration"
                aria-invalid={Boolean(errors.registration_url)}
                aria-describedby={errors.registration_url ? 'event-reg-url-error' : undefined}
                className={adminFieldClass(errors.registration_url)}
              />
              {errors.registration_url && (
                <p id="event-reg-url-error" role="alert" className={fieldErrorClass}>
                  {errors.registration_url}
                </p>
              )}
            </div>

            <div className="sm:col-span-2 lg:col-span-1">
              <label htmlFor="event-venue" className={ADMIN_LABEL_CLASS}>
                Venue Address
              </label>
              <input
                id="event-venue"
                type="text"
                value={values.venue}
                onChange={(e) => updateField('venue', e.target.value)}
                placeholder="Campus / Auditorium or City"
                className={adminFieldClass(false)}
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="event-online-details" className={ADMIN_LABEL_CLASS}>
                Online Participation / Meeting Details
              </label>
              <input
                id="event-online-details"
                type="text"
                value={values.online_details}
                onChange={(e) => updateField('online_details', e.target.value)}
                placeholder="e.g., Live on Zoom & Discord; access link emailed after registration"
                className={adminFieldClass(false)}
              />
            </div>

            <div>
              <label htmlFor="event-eligibility" className={ADMIN_LABEL_CLASS}>
                Eligibility Criteria
              </label>
              <input
                id="event-eligibility"
                type="text"
                value={values.eligibility}
                onChange={(e) => updateField('eligibility', e.target.value)}
                placeholder="e.g., B.Tech / BCA / MCA / Engineering students"
                className={adminFieldClass(false)}
              />
            </div>

            <div>
              <label htmlFor="event-organiser" className={ADMIN_LABEL_CLASS}>
                Organiser
              </label>
              <input
                id="event-organiser"
                type="text"
                value={values.organiser}
                onChange={(e) => updateField('organiser', e.target.value)}
                placeholder="PrathmBridge Technical Cell"
                className={adminFieldClass(false)}
              />
            </div>

            <div>
              <label htmlFor="event-contact" className={ADMIN_LABEL_CLASS}>
                Contact Information
              </label>
              <input
                id="event-contact"
                type="text"
                value={values.contact_information}
                onChange={(e) => updateField('contact_information', e.target.value)}
                placeholder="events@prathambridge.com / coordinator info"
                className={adminFieldClass(false)}
              />
            </div>

            {/* Technologies / Topics */}
            <div className="sm:col-span-2 lg:col-span-3">
              <label htmlFor="event-tech-input" className={ADMIN_LABEL_CLASS}>
                Technologies / Topics Covered
              </label>
              <div className="mt-1.5 flex items-center gap-2">
                <input
                  id="event-tech-input"
                  type="text"
                  value={techInput}
                  onChange={(e) => setTechInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      handleAddTech()
                    }
                  }}
                  placeholder="Type a topic (e.g., AI/ML, React, Robotics) and press Add"
                  className={adminFieldClass(false, 'mt-0 min-w-0 flex-1')}
                />
                <Button type="button" onClick={handleAddTech} variant="secondary" size="sm" className="shrink-0">
                  Add Topic
                </Button>
              </div>
              {values.technologies.length > 0 && (
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {values.technologies.map((tech) => (
                    <span
                      key={tech}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--pb-border)] bg-[var(--pb-card-subtle)] px-3 py-1 font-sans text-xs font-medium text-[var(--pb-ink)]"
                    >
                      {tech}
                      <button
                        type="button"
                        onClick={() => handleRemoveTech(tech)}
                        aria-label={`Remove ${tech}`}
                        className="text-[var(--pb-muted-soft)] hover:text-[#DC2626] cursor-pointer"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </AdminPanel>

        {/* Section 3: Event Banner Image */}
        <AdminPanel className="p-6">
          <div className="flex items-center gap-2">
            <ImagePlus className="h-4 w-4 text-[var(--pb-brand-text)]" strokeWidth={1.75} />
            <h3 className={ADMIN_SECTION_TITLE_CLASS}>3. Event Banner Image</h3>
          </div>
          <p className="mt-1 text-xs text-[var(--pb-muted)]">
            Upload a PNG, JPG, or WebP banner image (max 5 MB). Stored securely in the event-images
            bucket.
          </p>

          <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center">
            {bannerPreviewUrl ? (
              <div className="relative w-full max-w-xs overflow-hidden rounded-2xl border border-[var(--pb-border)] bg-[var(--pb-card-subtle)]">
                <img
                  src={bannerPreviewUrl}
                  alt="Event banner preview"
                  className="aspect-[16/9] w-full object-cover"
                />
                <button
                  type="button"
                  onClick={handleRemoveBanner}
                  aria-label="Remove banner image"
                  className="absolute top-2 right-2 rounded-full border border-[var(--pb-border)] bg-[var(--pb-card)] p-1.5 text-[#DC2626] shadow hover:bg-rose-50 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <div className="flex aspect-[16/9] w-full max-w-xs items-center justify-center rounded-2xl border border-dashed border-[var(--pb-border-strong)] bg-[var(--pb-card-subtle)] text-xs text-[var(--pb-muted-soft)]">
                No banner selected
              </div>
            )}

            <label className="inline-flex items-center gap-2 rounded-xl border border-[var(--pb-border-strong)] bg-[var(--pb-card-subtle)] px-4 py-2.5 text-xs font-semibold text-[var(--pb-ink)] transition hover:border-[var(--pb-brand-text)] hover:bg-[var(--pb-brand-tint)] cursor-pointer">
              <Upload className="h-4 w-4 text-[var(--pb-brand-text)]" />
              {bannerPreviewUrl ? 'Replace Banner Image' : 'Upload Banner Image'}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleBannerSelect}
                className="sr-only"
              />
            </label>
          </div>
          {bannerMissingFileName && !bannerPreviewUrl && (
            <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800">
              <FileWarning className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <span>
                Your previously selected banner image (<strong>{bannerMissingFileName}</strong>) was
                not uploaded before reload. Please select the image file again and save the draft to
                upload it.
              </span>
            </div>
          )}
          {errors.banner && <p className={fieldErrorClass}>{errors.banner}</p>}
        </AdminPanel>

        {/* Section 4: Rules, Schedule & FAQs */}
        <AdminPanel className="space-y-6 p-6">
          <h3 className={ADMIN_SECTION_TITLE_CLASS}>4. Rules, Event Schedule &amp; FAQs</h3>

          <div>
            <label htmlFor="event-rules" className={ADMIN_LABEL_CLASS}>
              Rules &amp; Guidelines
            </label>
            <textarea
              id="event-rules"
              rows={4}
              value={values.rules}
              onChange={(e) => updateField('rules', e.target.value)}
              placeholder="Submission standards, team formation rules, code of conduct, judging criteria..."
              aria-invalid={Boolean(errors.rules)}
              className={adminFieldClass(errors.rules)}
            />
            {errors.rules && (
              <p role="alert" className={fieldErrorClass}>
                {errors.rules}
              </p>
            )}
          </div>

          {/* Schedule Builder */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className={ADMIN_LABEL_CLASS}>Event Schedule</span>
              <Button
                type="button"
                onClick={() =>
                  updateField('schedule', [
                    ...values.schedule,
                    { localKey: makeLocalKey('sched'), day: '', time: '', title: '', description: '' },
                  ])
                }
                variant="secondary"
                size="sm"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add Session</span>
              </Button>
            </div>
            {errors.schedule && (
              <p role="alert" className={fieldErrorClass}>
                {errors.schedule}
              </p>
            )}

            <div className="mt-3 space-y-3">
              {values.schedule.map((item, idx) => (
                <div
                  key={item.localKey}
                  className="space-y-3 rounded-2xl border border-[var(--pb-border)] bg-[var(--pb-card-subtle)] p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-display text-xs font-semibold uppercase tracking-wider tabular-nums text-[var(--pb-eyebrow)]">
                      Session #{idx + 1}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() =>
                          updateField(
                            'schedule',
                            values.schedule.map((s, i) =>
                              i === idx ? values.schedule[idx - 1] : i === idx - 1 ? item : s
                            )
                          )
                        }
                        className="rounded-lg p-1 text-[var(--pb-muted)] hover:bg-[var(--pb-card)] disabled:opacity-40 cursor-pointer"
                        aria-label="Move session up"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === values.schedule.length - 1}
                        onClick={() =>
                          updateField(
                            'schedule',
                            values.schedule.map((s, i) =>
                              i === idx ? values.schedule[idx + 1] : i === idx + 1 ? item : s
                            )
                          )
                        }
                        className="rounded-lg p-1 text-[var(--pb-muted)] hover:bg-[var(--pb-card)] disabled:opacity-40 cursor-pointer"
                        aria-label="Move session down"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateField(
                            'schedule',
                            values.schedule.filter((_, i) => i !== idx)
                          )
                        }
                        className="rounded-lg p-1 text-[#DC2626] hover:bg-rose-50 cursor-pointer"
                        aria-label="Remove session"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-3">
                    <input
                      type="text"
                      value={item.day}
                      onChange={(e) =>
                        updateField(
                          'schedule',
                          values.schedule.map((s, i) => (i === idx ? { ...s, day: e.target.value } : s))
                        )
                      }
                      aria-label={`Session ${idx + 1} day or stage`}
                      placeholder="Day / Stage (e.g., Day 1)"
                      className={nestedInputClass}
                    />
                    <input
                      type="text"
                      value={item.time}
                      onChange={(e) =>
                        updateField(
                          'schedule',
                          values.schedule.map((s, i) => (i === idx ? { ...s, time: e.target.value } : s))
                        )
                      }
                      aria-label={`Session ${idx + 1} time`}
                      placeholder="Time (e.g., 10:00 AM - 12:30 PM)"
                      className={nestedInputClass}
                    />
                    <input
                      type="text"
                      value={item.title}
                      onChange={(e) =>
                        updateField(
                          'schedule',
                          values.schedule.map((s, i) => (i === idx ? { ...s, title: e.target.value } : s))
                        )
                      }
                      aria-label={`Session ${idx + 1} title`}
                      placeholder="Session title *"
                      className={nestedInputClass}
                    />
                  </div>
                  <input
                    type="text"
                    value={item.description}
                    onChange={(e) =>
                      updateField(
                        'schedule',
                        values.schedule.map((s, i) =>
                          i === idx ? { ...s, description: e.target.value } : s
                        )
                      )
                    }
                    aria-label={`Session ${idx + 1} description`}
                    placeholder="Session details (optional)"
                    className={nestedInputClass}
                  />
                </div>
              ))}
            </div>
          </div>

          {/* FAQs Builder */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-sans text-sm font-medium text-[var(--pb-ink)]">
                <HelpCircle className="h-4 w-4 text-[var(--pb-brand-text)]" strokeWidth={1.75} aria-hidden="true" />
                Event FAQs (optional)
              </span>
              <Button
                type="button"
                onClick={() =>
                  updateField('faqs', [
                    ...values.faqs,
                    { localKey: makeLocalKey('faq'), question: '', answer: '' },
                  ])
                }
                variant="secondary"
                size="sm"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add FAQ</span>
              </Button>
            </div>
            {errors.faqs && (
              <p role="alert" className={fieldErrorClass}>
                {errors.faqs}
              </p>
            )}

            <div className="mt-3 space-y-3">
              {values.faqs.map((faq, idx) => (
                <div
                  key={faq.localKey}
                  className="space-y-2.5 rounded-2xl border border-[var(--pb-border)] bg-[var(--pb-card-subtle)] p-4"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-display text-xs font-semibold uppercase tracking-wider tabular-nums text-[var(--pb-eyebrow)]">
                      FAQ #{idx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updateField(
                          'faqs',
                          values.faqs.filter((_, i) => i !== idx)
                        )
                      }
                      className="rounded-lg p-1 text-[#DC2626] hover:bg-rose-50 cursor-pointer"
                      aria-label={`Remove FAQ ${idx + 1}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                  <input
                    type="text"
                    value={faq.question}
                    onChange={(e) =>
                      updateField(
                        'faqs',
                        values.faqs.map((f, i) => (i === idx ? { ...f, question: e.target.value } : f))
                      )
                    }
                    aria-label={`FAQ ${idx + 1} question`}
                    placeholder="Question"
                    className={nestedInputClass}
                  />
                  <textarea
                    rows={2}
                    value={faq.answer}
                    onChange={(e) =>
                      updateField(
                        'faqs',
                        values.faqs.map((f, i) => (i === idx ? { ...f, answer: e.target.value } : f))
                      )
                    }
                    aria-label={`FAQ ${idx + 1} answer`}
                    placeholder="Answer"
                    className={nestedInputClass}
                  />
                </div>
              ))}
            </div>
          </div>
        </AdminPanel>

        {/* Section 5: Post-Event Results, Gallery & Highlights */}
        <AdminPanel className="space-y-6 p-6">
          <div>
            <h3 className={ADMIN_SECTION_TITLE_CLASS}>
              5. Past Event Highlights, Winners &amp; Gallery Management
            </h3>
            <p className="mt-1 text-xs text-[var(--pb-muted)]">
              Only items explicitly marked as published appear on the public website.
            </p>
          </div>

          {/* Gallery Manager */}
          <div className="space-y-3 border-t border-[var(--pb-border)] pt-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Images className="h-4 w-4 text-[var(--pb-brand-text)]" strokeWidth={1.75} />
                <span className="font-display text-xs font-semibold uppercase tracking-[0.12em] text-[var(--pb-eyebrow)]">
                  Event Gallery Photos
                </span>
              </div>
              <label className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--pb-border-strong)] bg-[var(--pb-card-subtle)] px-3.5 py-2 text-xs font-semibold text-[var(--pb-ink)] transition-colors hover:border-[var(--pb-brand-text)] hover:bg-[var(--pb-brand-tint)] cursor-pointer">
                <Upload className="h-3.5 w-3.5 text-[var(--pb-brand-text)]" />
                Add Gallery Images
                <input
                  type="file"
                  multiple
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleAddGalleryFiles}
                  className="sr-only"
                />
              </label>
            </div>
            {errors.gallery && <p className={fieldErrorClass}>{errors.gallery}</p>}

            {galleryItems.length > 0 && (
              <div className="grid gap-3 sm:grid-cols-2">
                {galleryItems.map((gal, idx) => (
                  <div
                    key={gal.localKey}
                    className="space-y-2.5 rounded-2xl border border-[var(--pb-border)] bg-[var(--pb-card-subtle)] p-3"
                  >
                    <div className="relative overflow-hidden rounded-xl border border-[var(--pb-border)] bg-[var(--pb-card)]">
                      {gal.previewUrl ? (
                        <img
                          src={gal.previewUrl}
                          alt={gal.caption || `Gallery photo ${idx + 1}`}
                          className="aspect-[16/9] w-full object-cover"
                        />
                      ) : (
                        <div className="flex aspect-[16/9] flex-col items-center justify-center gap-2 bg-amber-50 px-4 text-center text-xs text-amber-800">
                          <FileWarning className="h-5 w-5 text-amber-600" />
                          <span>
                            &ldquo;{gal.pendingFileName || 'Selected image'}&rdquo; needs to be
                            re-selected after reload.
                          </span>
                          <label className="rounded-lg border border-[var(--pb-border)] bg-[var(--pb-card)] px-2.5 py-1 font-semibold text-[var(--pb-ink)] hover:bg-[var(--pb-card-subtle)] cursor-pointer">
                            Select Image Again
                            <input
                              type="file"
                              accept="image/png,image/jpeg,image/webp"
                              onChange={(e) => handleReselectGalleryFile(idx, e)}
                              className="sr-only"
                            />
                          </label>
                        </div>
                      )}
                    </div>
                    <input
                      type="text"
                      value={gal.caption}
                      onChange={(e) =>
                        setGalleryItems((prev) =>
                          prev.map((g, i) => (i === idx ? { ...g, caption: e.target.value } : g))
                        )
                      }
                      aria-label={`Gallery photo ${idx + 1} caption`}
                      placeholder="Photo caption (optional)"
                      className={cn(nestedInputClass, 'py-1.5')}
                    />
                    <div className="flex items-center justify-between gap-2">
                      <label className="inline-flex items-center gap-2 text-xs font-medium text-[var(--pb-ink)] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={gal.isPublished}
                          onChange={(e) =>
                            setGalleryItems((prev) =>
                              prev.map((g, i) =>
                                i === idx ? { ...g, isPublished: e.target.checked } : g
                              )
                            )
                          }
                          className="h-4 w-4 rounded border-[var(--pb-border-strong)] accent-[var(--pb-brand-text)]"
                        />
                        Publish photo
                      </label>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveItem(setGalleryItems, idx, -1)}
                          className="rounded-lg p-1 text-[var(--pb-muted)] hover:bg-[var(--pb-card)] disabled:opacity-40 cursor-pointer"
                          aria-label={`Move photo ${idx + 1} up`}
                        >
                          <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === galleryItems.length - 1}
                          onClick={() => moveItem(setGalleryItems, idx, 1)}
                          className="rounded-lg p-1 text-[var(--pb-muted)] hover:bg-[var(--pb-card)] disabled:opacity-40 cursor-pointer"
                          aria-label={`Move photo ${idx + 1} down`}
                        >
                          <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            revokeBlobUrl(gal.previewUrl)
                            if (gal.rawImageUrl) {
                              setRemovedGalleryPaths((prev) => [...prev, gal.rawImageUrl])
                            }
                            setGalleryItems((prev) => prev.filter((_, i) => i !== idx))
                          }}
                          className="rounded-lg p-1 text-[#DC2626] hover:bg-rose-50 cursor-pointer"
                          aria-label={`Remove gallery photo ${idx + 1}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Winners / Results Manager */}
          <div className="space-y-3 border-t border-[var(--pb-border)] pt-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Award className="h-4 w-4 text-amber-600" strokeWidth={1.75} aria-hidden="true" />
                <span className="font-display text-xs font-semibold uppercase tracking-[0.12em] text-[var(--pb-eyebrow)]">
                  Winners &amp; Results
                </span>
              </div>
              <Button
                type="button"
                onClick={() =>
                  setResultItems((prev) => [
                    ...prev,
                    {
                      localKey: makeLocalKey('res'),
                      id: null,
                      winnerName: '',
                      position: '',
                      description: '',
                      isPublished: false,
                    },
                  ])
                }
                variant="secondary"
                size="sm"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add Winner / Recognition</span>
              </Button>
            </div>
            {errors.results && (
              <p role="alert" className={fieldErrorClass}>
                {errors.results}
              </p>
            )}

            {resultItems.map((res, idx) => (
              <div
                key={res.localKey}
                className="space-y-2.5 rounded-2xl border border-[var(--pb-border)] bg-[var(--pb-card-subtle)] p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--pb-ink)] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={res.isPublished}
                      onChange={(e) =>
                        setResultItems((prev) =>
                          prev.map((r, i) =>
                            i === idx ? { ...r, isPublished: e.target.checked } : r
                          )
                        )
                      }
                      className="h-4 w-4 rounded border-[var(--pb-border-strong)] accent-[var(--pb-brand-text)]"
                    />
                    Publish winner publicly
                  </label>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveItem(setResultItems, idx, -1)}
                      aria-label={`Move winner ${idx + 1} up`}
                      className="rounded-lg p-1 text-[var(--pb-muted)] hover:bg-[var(--pb-card)] disabled:opacity-40 cursor-pointer"
                    >
                      <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === resultItems.length - 1}
                      onClick={() => moveItem(setResultItems, idx, 1)}
                      aria-label={`Move winner ${idx + 1} down`}
                      className="rounded-lg p-1 text-[var(--pb-muted)] hover:bg-[var(--pb-card)] disabled:opacity-40 cursor-pointer"
                    >
                      <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setResultItems((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label={`Remove winner ${idx + 1}`}
                      className="rounded-lg p-1 text-[#DC2626] hover:bg-rose-50 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <input
                    type="text"
                    value={res.position}
                    onChange={(e) =>
                      setResultItems((prev) =>
                        prev.map((r, i) => (i === idx ? { ...r, position: e.target.value } : r))
                      )
                    }
                    aria-label={`Winner ${idx + 1} position or award`}
                    placeholder="Position / Award (e.g., 1st Place) *"
                    className={nestedInputClass}
                  />
                  <input
                    type="text"
                    value={res.winnerName}
                    onChange={(e) =>
                      setResultItems((prev) =>
                        prev.map((r, i) => (i === idx ? { ...r, winnerName: e.target.value } : r))
                      )
                    }
                    aria-label={`Winner ${idx + 1} name`}
                    placeholder="Winner or Team Name *"
                    className={nestedInputClass}
                  />
                </div>
                <input
                  type="text"
                  value={res.description}
                  onChange={(e) =>
                    setResultItems((prev) =>
                      prev.map((r, i) => (i === idx ? { ...r, description: e.target.value } : r))
                    )
                  }
                  aria-label={`Winner ${idx + 1} project summary`}
                  placeholder="Winning project or summary (optional)"
                  className={nestedInputClass}
                />
              </div>
            ))}
          </div>

          {/* Highlights, Outcomes Summary & Verified Resources */}
          <div className="space-y-4 border-t border-[var(--pb-border)] pt-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="font-display text-xs font-semibold uppercase tracking-[0.12em] text-[var(--pb-eyebrow)]">
                Event Highlights, Recap &amp; Resource Links
              </span>
              <label className="inline-flex items-center gap-2 rounded-xl border border-[var(--pb-brand-border)] bg-[var(--pb-brand-tint)] px-3 py-1.5 text-xs font-semibold text-[var(--pb-brand-text)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={outcomesPublished}
                  onChange={(e) => setOutcomesPublished(e.target.checked)}
                  className="h-4 w-4 rounded border-[var(--pb-border-strong)] accent-[var(--pb-brand-text)]"
                />
                Publish highlights, summary &amp; links publicly
              </label>
            </div>

            <div>
              <label htmlFor="event-outcomes-summary" className={ADMIN_LABEL_CLASS}>
                Post-Event Announcement / Recap Summary
              </label>
              <textarea
                id="event-outcomes-summary"
                rows={3}
                value={resultsSummary}
                onChange={(e) => setResultsSummary(e.target.value)}
                placeholder="Share judging takeaways, attendance stats, or completion announcements..."
                className={adminFieldClass(false)}
              />
            </div>

            <div>
              <label htmlFor="event-highlight-input" className={ADMIN_LABEL_CLASS}>
                Key Highlights
              </label>
              <div className="mt-1.5 flex items-center gap-2">
                <input
                  id="event-highlight-input"
                  type="text"
                  value={highlightInput}
                  onChange={(e) => setHighlightInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      handleAddHighlight()
                    }
                  }}
                  placeholder="e.g., 140+ student builders submitted 38 working prototypes"
                  className={adminFieldClass(false, 'mt-0 min-w-0 flex-1')}
                />
                <Button type="button" onClick={handleAddHighlight} variant="secondary" size="sm" className="shrink-0">
                  Add
                </Button>
              </div>
              {highlights.length > 0 && (
                <ul className="mt-2.5 space-y-1.5">
                  {highlights.map((item, idx) => (
                    <li
                      key={idx}
                      className="flex items-center justify-between gap-2 rounded-xl border border-[var(--pb-border)] bg-[var(--pb-card-subtle)] px-3 py-1.5 text-xs text-[var(--pb-ink)]"
                    >
                      <span className="min-w-0 break-words">{item}</span>
                      <button
                        type="button"
                        onClick={() => setHighlights((prev) => prev.filter((_, i) => i !== idx))}
                        aria-label={`Remove highlight ${idx + 1}`}
                        className="shrink-0 text-[#DC2626] hover:opacity-80 cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-sans text-sm font-medium text-[var(--pb-ink)]">
                  <Link2 className="h-3.5 w-3.5 text-[var(--pb-brand-text)]" aria-hidden="true" />
                  Certificate &amp; Resource Links (https://...)
                </span>
                <Button
                  type="button"
                  onClick={() =>
                    setResourceLinks((prev) => [
                      ...prev,
                      { localKey: makeLocalKey('rlink'), label: '', url: '' },
                    ])
                  }
                  variant="secondary"
                  size="sm"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Add Resource Link</span>
                </Button>
              </div>
              {errors.resource_links && (
                <p role="alert" className={fieldErrorClass}>
                  {errors.resource_links}
                </p>
              )}

              <div className="mt-2.5 space-y-2">
                {resourceLinks.map((rLink, idx) => (
                  <div key={rLink.localKey} className="grid gap-2 sm:grid-cols-[1fr_1.4fr_auto]">
                    <input
                      type="text"
                      value={rLink.label}
                      onChange={(e) =>
                        setResourceLinks((prev) =>
                          prev.map((l, i) => (i === idx ? { ...l, label: e.target.value } : l))
                        )
                      }
                      aria-label={`Resource link ${idx + 1} label`}
                      placeholder="Label (e.g., Download Problem Statements)"
                      className={adminFieldClass(false, 'mt-0 text-xs')}
                    />
                    <input
                      type="url"
                      value={rLink.url}
                      onChange={(e) =>
                        setResourceLinks((prev) =>
                          prev.map((l, i) => (i === idx ? { ...l, url: e.target.value } : l))
                        )
                      }
                      aria-label={`Resource link ${idx + 1} URL`}
                      placeholder="https://..."
                      className={adminFieldClass(false, 'mt-0 text-xs')}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setResourceLinks((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="justify-self-start rounded-xl border border-[var(--pb-border)] p-2 text-[#DC2626] hover:bg-rose-50 cursor-pointer sm:justify-self-auto"
                      aria-label={`Remove resource link ${idx + 1}`}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </AdminPanel>

        {/* Bottom Actions */}
        <AdminPanel className="flex flex-wrap items-center justify-between gap-3 px-6 py-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setDiscardConfirmOpen(true)}
              disabled={saving || discarding}
              className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-50 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Discard Draft
            </button>

            <Button
              type="button"
              onClick={onCancel}
              disabled={saving || discarding}
              variant="ghost"
              size="sm"
              className="rounded-full"
            >
              Back to List
            </Button>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              type="button"
              onClick={() => setPreviewOpen(true)}
              disabled={saving || discarding}
              variant="secondary"
              size="sm"
              className="rounded-full"
            >
              <Eye className="h-3.5 w-3.5 text-[var(--pb-brand-text)]" />
              <span>Preview Event</span>
            </Button>

            <Button
              type="button"
              onClick={handleSaveDraftClick}
              disabled={saving || discarding}
              variant="secondary"
              size="sm"
              className="rounded-full"
            >
              <Save className="h-3.5 w-3.5 text-[var(--pb-brand-text)]" />
              <span>Save Draft</span>
            </Button>

            <Button
              type="submit"
              disabled={saving || discarding}
              variant="primary"
              size="sm"
              className="rounded-full"
            >
              {saving ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Saving Event...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>{publishButtonLabel}</span>
                </>
              )}
            </Button>
          </div>
        </AdminPanel>
      </form>

      <EventPreviewModal
        open={previewOpen}
        event={buildPreviewEventObject()}
        onClose={() => setPreviewOpen(false)}
      />

      <ConfirmDialog
        open={discardConfirmOpen}
        title={isLivePublishedRow ? 'Discard Unsaved Local Edits?' : 'Discard Event Draft?'}
        description={
          isLivePublishedRow
            ? 'This clears your temporary local draft changes in this browser. Your live published event on the website will remain intact.'
            : supabaseEventId
              ? 'This permanently removes the saved draft record and clears any unsaved local changes.'
              : 'This permanently clears all unsaved fields from this browser draft.'
        }
        confirmLabel="Discard Draft"
        variant="danger"
        isProcessing={discarding}
        onConfirm={handleDiscardConfirmed}
        onCancel={() => setDiscardConfirmOpen(false)}
      />
    </div>
  )
}
