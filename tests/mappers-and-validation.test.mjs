import test from 'node:test'
import assert from 'node:assert/strict'
import {
  buildCourseCategoriesList,
  buildCourseCategoryGroups,
  mapDbCourseToUi,
  slugifyCourseTitle,
} from '../src/lib/courseMapper.js'
import { validateCourseForm } from '../src/lib/courseValidation.js'
import { validateEnquiryForm } from '../src/utils/validation.js'
import {
  applyEnquiryFilters,
  buildEnquiriesCsvString,
  escapeCsvCell,
  sanitizePostgrestSearch,
} from '../src/services/enquiriesService.js'
import { resolveStorageImageUrl } from '../src/lib/supabaseClient.js'
import { validateCourseImageFile } from '../src/services/coursesService.js'
import { submitEnquiry } from '../src/utils/submitEnquiry.js'
import {
  getRegistrationAvailability,
  getSuggestedStatusFromDates,
  mapDbEventToUi,
  slugifyEventTitle,
  splitEventsForPublicView,
} from '../src/lib/eventMapper.js'
import { isSafeHttpUrl, validateEventForm } from '../src/lib/eventValidation.js'
import {
  clearEventDraft,
  migrateEventDraftScope,
  readActiveEventWorkspace,
  readEventDraft,
  resolveEventRestoreSource,
  writeActiveEventWorkspace,
  writeEventDraft,
} from '../src/lib/eventDraftStorage.js'
import {
  mapDbPlacementToUi,
  validatePlacementForm,
  validatePlacementImageFile,
} from '../src/lib/placementMapper.js'

test('slugifyCourseTitle produces clean URL-safe slugs', () => {
  assert.equal(slugifyCourseTitle('  Data Science & AI! '), 'data-science-ai')
  assert.equal(slugifyCourseTitle('Java FullStack Development'), 'java-fullstack-development')
})

test('mapDbCourseToUi normalizes DB snake_case and module payloads for UI components', () => {
  const dbRow = {
    id: '11111111-1111-1111-1111-111111111111',
    title: 'AI Engineering',
    slug: 'ai-engineering',
    short_description: 'Hands-on AI models & agents.',
    full_description: 'Deep practical program covering ML and agent orchestration.',
    category: 'Other Specialized Courses',
    duration: '12 Weeks',
    eligibility: 'CS & Engineering students',
    skill_level: 'Intermediate',
    course_image: '/images/courses/data-science-and-ai.svg',
    technologies: ['Python', 'PyTorch'],
    learning_outcomes: {
      objectives: ['Build LLM pipelines'],
      skills: ['Agent Design'],
    },
    featured: true,
    status: 'published',
    display_order: 5,
    course_modules: [
      {
        id: 'mod-b',
        module_title: 'Second Module',
        module_description: 'Integration step',
        lecture_topics: ['Topic B'],
        projects: { assignment: 'Lab B', items: ['Project B'] },
        display_order: 2,
      },
      {
        id: 'mod-a',
        module_title: 'First Module',
        module_description: 'Foundations step',
        lecture_topics: ['Topic A'],
        projects: { assignment: 'Lab A', items: ['Project A1', 'Project A2'] },
        display_order: 1,
      },
    ],
  }

  const mapped = mapDbCourseToUi(dbRow)
  assert.equal(mapped.shortDescription, 'Hands-on AI models & agents.')
  assert.equal(mapped.overview, dbRow.full_description)
  assert.equal(mapped.skillLevel, 'Intermediate')
  assert.deepEqual(mapped.learningObjectives, ['Build LLM pipelines'])
  assert.deepEqual(mapped.skillsGained, ['Agent Design'])
  assert.equal(mapped.curriculum.length, 2)
  assert.equal(mapped.curriculum[0].code, '01')
  assert.equal(mapped.curriculum[0].title, 'First Module')
  assert.deepEqual(mapped.curriculum[0].projects, ['Project A1', 'Project A2'])
  assert.equal(mapped.curriculum[1].code, '02')

  const categories = buildCourseCategoriesList([mapped])
  assert.deepEqual(categories, ['All Programs', 'Other Specialized Courses'])
  const groups = buildCourseCategoryGroups([mapped])
  assert.equal(groups.length, 1)
  assert.equal(groups[0].courses[0].slug, 'ai-engineering')
})

test('validateCourseForm catches invalid inputs and passes valid payloads', () => {
  const invalidErrors = validateCourseForm(
    {
      title: 'A',
      slug: 'Invalid Slug!',
      category: '',
      shortDescription: 'Hi',
      fullDescription: 'Short',
      skillLevel: '',
      displayOrder: -1,
    },
    [{ title: 'X' }]
  )
  assert.ok(invalidErrors.title)
  assert.ok(invalidErrors.slug)
  assert.ok(invalidErrors.category)
  assert.ok(invalidErrors.shortDescription)
  assert.ok(invalidErrors.fullDescription)
  assert.ok(invalidErrors.displayOrder)
  assert.ok(invalidErrors.modules[0])

  const validErrors = validateCourseForm(
    {
      title: 'Rust Systems',
      slug: 'rust-systems',
      category: 'Basic Courses',
      shortDescription: 'Systems programming fundamentals in Rust.',
      fullDescription: 'Memory safety, ownership, concurrency, and CLI projects in Rust.',
      skillLevel: 'Intermediate',
      displayOrder: 1,
    },
    [{ title: 'Ownership & Borrowing' }]
  )
  assert.deepEqual(validErrors, {})
})

test('validateEnquiryForm enforces required constraints cleanly', () => {
  const bad = validateEnquiryForm({
    fullName: 'A',
    email: 'not-an-email',
    phone: '123',
    college: '',
    course: '',
    message: 'hi',
    consent: false,
  })
  assert.ok(bad.fullName)
  assert.ok(bad.email)
  assert.ok(bad.phone)
  assert.ok(bad.college)
  assert.ok(bad.course)
  assert.ok(bad.message)
  assert.ok(bad.consent)

  const ok = validateEnquiryForm({
    fullName: 'Aarav Sharma',
    email: 'aarav@college.edu',
    phone: '+91 98765 43210',
    college: 'National Institute of Tech',
    course: 'Java FullStack Development',
    message: 'I would like upcoming batch timings and module details.',
    consent: true,
  })
  assert.deepEqual(ok, {})
})

test('sanitizePostgrestSearch, CSV injection escaping, and image validation protect against abuse', () => {
  assert.equal(sanitizePostgrestSearch('john,email.eq.hack(1)%*'), 'john email.eq.hack 1')
  assert.equal(escapeCsvCell('=CMD("calc")'), '"\'=CMD(""calc"")"')
  assert.equal(escapeCsvCell('+12345'), '"\'+12345"')

  const csv = buildEnquiriesCsvString([
    {
      id: 'id-1',
      full_name: '=MALICIOUS',
      email: 'student@college.edu',
      phone: '9876543210',
      college: 'Tech University',
      course_name: 'DSA',
      status: 'New',
      message: 'Hello "world"',
      admin_notes: 'Private note',
      source_page: '/contact',
      created_at: '2026-12-02T10:00:00Z',
      updated_at: '2026-12-02T10:00:00Z',
    },
  ])
  assert.match(csv, /^"ID","Full Name"/)
  assert.match(csv, /"'=MALICIOUS"/)
  assert.match(csv, /"Hello ""world"""/)

  assert.match(validateCourseImageFile({ type: 'image/svg+xml', size: 100 }), /Unsupported/)
  assert.match(validateCourseImageFile({ type: 'image/png', size: 6 * 1024 * 1024 }), /5 MB/)
  assert.equal(validateCourseImageFile({ type: 'image/webp', size: 1024 * 1024 }), '')
})

test('submitEnquiry blocks honeypot spam and reports missing configuration instead of false success', async () => {
  const spamRes = await submitEnquiry({ botcheck: 'http://spam.invalid' })
  assert.equal(spamRes.ok, false)
  assert.equal(spamRes.code, 'SPAM_BLOCKED')

  const unconfiguredRes = await submitEnquiry({
    fullName: 'Aarav Sharma',
    email: 'aarav@college.edu',
    phone: '9876543210',
    college: 'Tech College',
    course: 'DSA',
    message: 'Looking for batch timings and module info.',
    consent: true,
    botcheck: '',
  })
  assert.equal(unconfiguredRes.ok, false)
  assert.equal(unconfiguredRes.code, 'MISSING_CONFIG')
})

test('Event mappers and validators handle dates, safe URLs, advisory hints, and public filtering cleanly', () => {
  assert.equal(slugifyEventTitle('AI Innovation Hackathon 2026!'), 'ai-innovation-hackathon-2026')
  assert.equal(isSafeHttpUrl('https://prathambridge.com/register'), true)
  assert.equal(isSafeHttpUrl('javascript:alert(1)'), false)
  assert.equal(isSafeHttpUrl('data:text/html,xss'), false)

  const invalidEvent = validateEventForm({
    title: 'X',
    slug: 'BAD SLUG',
    short_description: 'No',
    description: 'Too short',
    category: '',
    start_date: '2026-12-20',
    end_date: '2026-12-18',
    registration_url: 'javascript:alert(1)',
    resource_links: [{ label: 'Bad', url: 'data:text/plain,nope' }],
    results: [{ winner_name: '', position: '1st' }],
  })
  assert.equal(invalidEvent.valid, false)
  assert.ok(invalidEvent.errors.title)
  assert.ok(invalidEvent.errors.slug)
  assert.ok(invalidEvent.errors.end_date)
  assert.ok(invalidEvent.errors.registration_url)
  assert.ok(invalidEvent.errors.resource_links)
  assert.ok(invalidEvent.errors.results)

  const validEvent = validateEventForm({
    title: 'Campus Cloud Sprint 2026',
    slug: 'campus-cloud-sprint-2026',
    short_description: 'Hands-on cloud architecture build challenge for students.',
    description: 'Build scalable microservices over a 24-hour engineering sprint with mentors.',
    category: 'Hackathon',
    event_mode: 'Hybrid',
    status: 'Registration Open',
    start_date: '2026-12-20',
    end_date: '2026-12-21',
    registration_url: 'https://forms.example.com/register',
  })
  assert.equal(validEvent.valid, true)

  const pastSuggestion = getSuggestedStatusFromDates(
    { status: 'Registration Open', start_date: '2025-01-10', end_date: '2025-01-11' },
    new Date('2026-01-01T10:00:00Z')
  )
  assert.equal(pastSuggestion?.suggestedStatus, 'Completed')

  const regOpen = getRegistrationAvailability({
    status: 'Registration Open',
    registrationUrl: 'https://forms.example.com/register',
  })
  assert.equal(regOpen.isOpen, true)

  const regCancelled = getRegistrationAvailability({
    status: 'Cancelled',
    registrationUrl: 'https://forms.example.com/register',
  })
  assert.equal(regCancelled.isOpen, false)

  const mappedDraft = mapDbEventToUi({ id: 'e1', title: 'Draft', slug: 'draft', status: 'Draft' })
  const mappedUpcoming = mapDbEventToUi({
    id: 'e2',
    title: 'Open Hack',
    slug: 'open-hack',
    status: 'Registration Open',
    is_featured: true,
    start_date: '2026-12-22',
    registration_url: 'javascript:alert(1)',
    event_outcomes: { highlights: ['Keynote'], resource_links: [{ label: 'Bad', url: 'javascript:x' }], is_published: true },
  })
  const mappedPast = mapDbEventToUi({
    id: 'e3',
    title: 'Past Hack',
    slug: 'past-hack',
    status: 'Completed',
    start_date: '2025-11-10',
  })

  assert.equal(mappedUpcoming.registrationUrl, '')
  assert.deepEqual(mappedUpcoming.outcomes.resourceLinks, [])
  const split = splitEventsForPublicView([mappedDraft, mappedUpcoming, mappedPast])
  assert.equal(split.published.length, 2)
  assert.equal(split.featuredEvents.length, 1)
  assert.equal(split.upcomingEvents.length, 1)
  assert.equal(split.pastEvents.length, 1)
})

test('Event draft persistence saves to localStorage safely, migrates scopes, and prevents conflict overwrites', () => {
  const memoryMap = new Map()
  const mockStorage = {
    getItem: (k) => (memoryMap.has(k) ? memoryMap.get(k) : null),
    setItem: (k, v) => memoryMap.set(k, String(v)),
    removeItem: (k) => memoryMap.delete(k),
  }

  const adminId = 'admin-uuid-1'

  // Partial draft validation succeeds for drafts but blocks incomplete publishing and unsafe URLs
  const partialDraftOk = validateEventForm(
    {
      title: 'Robotics Workshop Draft',
      slug: 'robotics-workshop-draft',
      short_description: '',
      description: '',
      category: 'Workshop',
      start_date: '',
    },
    { isDraft: true }
  )
  assert.equal(partialDraftOk.valid, true)

  const partialPublishBlocked = validateEventForm(
    {
      title: 'Robotics Workshop Draft',
      slug: 'robotics-workshop-draft',
      short_description: '',
      description: '',
      category: 'Workshop',
      start_date: '',
      status: 'Upcoming',
    },
    { isDraft: false }
  )
  assert.equal(partialPublishBlocked.valid, false)
  assert.ok(partialPublishBlocked.errors.start_date)
  assert.ok(partialPublishBlocked.errors.short_description)

  // Save draft locally with an unuploaded local file placeholder (never storing File objects or blob: URLs)
  writeActiveEventWorkspace(adminId, { mode: 'create' }, mockStorage)
  assert.equal(readActiveEventWorkspace(adminId, mockStorage)?.mode, 'create')

  const writeRes = writeEventDraft(
    adminId,
    'new',
    {
      values: {
        title: 'Robotics Workshop Draft',
        short_description: 'Hands-on embedded lab',
        is_featured: true,
      },
      bannerMeta: {
        rawBannerUrl: '',
        bannerUrl: 'blob:http://localhost:5176/1234',
        hadUnsavedLocalFile: true,
        pendingFileName: 'workshop-banner.png',
      },
      galleryItems: [
        {
          localKey: 'gal-1',
          previewUrl: 'blob:http://localhost:5176/5678',
          caption: 'Hardware lab',
          file: { name: 'photo.jpg', size: 1200 },
        },
      ],
    },
    mockStorage
  )
  assert.equal(writeRes.ok, true)

  const restoredNew = readEventDraft(adminId, 'new', mockStorage)
  assert.equal(restoredNew.values.title, 'Robotics Workshop Draft')
  assert.equal(restoredNew.values.is_featured, true)
  assert.equal(restoredNew.bannerMeta.bannerUrl, '')
  assert.equal(restoredNew.bannerMeta.hadUnsavedLocalFile, true)
  assert.equal(restoredNew.bannerMeta.pendingFileName, 'workshop-banner.png')
  assert.equal(restoredNew.galleryItems[0].file, undefined)
  assert.equal(restoredNew.galleryItems[0].hadUnsavedLocalFile, true)
  assert.equal(restoredNew.galleryItems[0].pendingFileName, 'photo.jpg')

  // Migrating scope from 'new' to a saved Supabase UUID clears 'new' so duplicates cannot happen
  migrateEventDraftScope(adminId, 'new', 'evt-uuid-99', restoredNew, mockStorage)
  assert.equal(readEventDraft(adminId, 'new', mockStorage), null)
  assert.equal(readEventDraft(adminId, 'evt-uuid-99', mockStorage)?.supabaseEventId, 'evt-uuid-99')

  // Conflict resolution: newer server draft wins over older local draft
  const newerServerDecision = resolveEventRestoreSource({
    localDraft: {
      baseUpdatedAt: '2026-12-03T10:00:00Z',
      serverSavedAt: '2026-12-03T10:00:00Z',
      savedAt: '2026-12-03T10:05:00Z',
      values: { title: 'Stale Local' },
    },
    serverEvent: {
      id: 'evt-uuid-99',
      updatedAt: '2026-12-03T10:12:00Z',
      title: 'Newer Server Title',
    },
  })
  assert.equal(newerServerDecision.source, 'server')
  assert.equal(newerServerDecision.serverWasUpdatedMoreRecently, true)

  // Newer local draft edited after server updatedAt restores cleanly
  const newerLocalDecision = resolveEventRestoreSource({
    localDraft: {
      baseUpdatedAt: '2026-12-03T10:00:00Z',
      serverSavedAt: '2026-12-03T10:00:00Z',
      savedAt: '2026-12-03T10:15:00Z',
      values: { title: 'Fresh Unsaved Edit' },
    },
    serverEvent: {
      id: 'evt-uuid-99',
      updatedAt: '2026-12-03T10:00:00Z',
      title: 'Initial Draft',
    },
  })
  assert.equal(newerLocalDecision.source, 'local')
  assert.equal(newerLocalDecision.hasNewerLocalDraft, true)

  clearEventDraft(adminId, 'evt-uuid-99', mockStorage)
  assert.equal(readEventDraft(adminId, 'evt-uuid-99', mockStorage), null)
})

test('resolveStorageImageUrl rejects protocol-relative paths and applyEnquiryFilters ignores invalid dates safely', () => {
  assert.equal(resolveStorageImageUrl('course-images', '/images/hero-student.webp'), '/images/hero-student.webp')
  assert.equal(resolveStorageImageUrl('course-images', 'https://cdn.example.com/a.webp'), 'https://cdn.example.com/a.webp')
  assert.equal(resolveStorageImageUrl('course-images', '//evil.example/payload.png'), '')

  const calls = []
  const fakeQuery = {
    eq(col, val) {
      calls.push(['eq', col, val])
      return this
    },
    is(col, val) {
      calls.push(['is', col, val])
      return this
    },
    gte(col, val) {
      calls.push(['gte', col, val])
      return this
    },
    lte(col, val) {
      calls.push(['lte', col, val])
      return this
    },
    or(expr) {
      calls.push(['or', expr])
      return this
    },
  }

  assert.doesNotThrow(() =>
    applyEnquiryFilters(fakeQuery, {
      dateFrom: 'not-a-date',
      dateTo: '9999-99-99',
      status: 'New',
    })
  )
  assert.deepEqual(calls, [['eq', 'status', 'New']])

  calls.length = 0
  applyEnquiryFilters(fakeQuery, {
    dateFrom: '2026-12-01',
    dateTo: '2026-12-04',
  })
  assert.deepEqual(calls, [
    ['gte', 'created_at', '2026-12-01T00:00:00.000Z'],
    ['lte', 'created_at', '2026-12-04T23:59:59.999Z'],
  ])
})

test('Placement mapper and validators enforce field bounds, image constraints, and publish requirements', () => {
  const draftErrs = validatePlacementForm(
    { name: 'A', description: 'Hi', hasPhoto: false },
    { targetStatus: 'draft' }
  )
  assert.ok(draftErrs.name)
  assert.ok(draftErrs.description)
  assert.equal(draftErrs.photo, undefined, 'Drafts may be saved without an image initially')

  const pubErrs = validatePlacementForm(
    { name: 'Test Student', description: 'Placed after completing backend coursework.', hasPhoto: false },
    { targetStatus: 'published' }
  )
  assert.ok(pubErrs.photo, 'Publishing requires a student photo')

  const validPubErrs = validatePlacementForm(
    { name: 'Test Student', description: 'Placed after completing backend coursework.', hasPhoto: true },
    { targetStatus: 'published' }
  )
  assert.deepEqual(validPubErrs, {})

  assert.equal(validatePlacementImageFile({ type: 'image/gif', size: 100 }).valid, false)
  assert.equal(validatePlacementImageFile({ type: 'image/webp', size: 6 * 1024 * 1024 }).valid, false)
  assert.equal(validatePlacementImageFile({ type: 'image/webp', size: 120_000 }).valid, true)

  const mapped = mapDbPlacementToUi({
    id: 'place-1',
    name: '  Student One  ',
    description: '  Completed full-stack project track.  ',
    photo_url: 'https://example.supabase.co/storage/v1/object/public/placement-images/students/photo.webp',
    status: 'published',
    created_at: '2026-12-05T00:00:00Z',
    updated_at: '2026-12-05T00:00:00Z',
  })
  assert.equal(mapped.name, 'Student One')
  assert.equal(mapped.description, 'Completed full-stack project track.')
  assert.equal(
    mapped.photoPath,
    'https://example.supabase.co/storage/v1/object/public/placement-images/students/photo.webp'
  )
  assert.equal(mapped.status, 'published')
  assert.equal(
    mapped.photoUrl,
    'https://example.supabase.co/storage/v1/object/public/placement-images/students/photo.webp'
  )

  const mappedStoragePath = mapDbPlacementToUi({
    id: 'place-2',
    name: 'Student Two',
    description: 'Built backend API project.',
    photo_url: 'students/photo.webp',
    status: 'draft',
  })
  assert.equal(mappedStoragePath.photoPath, 'students/photo.webp')
  assert.equal(mappedStoragePath.status, 'draft')
})
