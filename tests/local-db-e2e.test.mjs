import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createClient } from '@supabase/supabase-js'

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pb-local-db-'))
process.env.LOCAL_DB_PATH = path.join(tmpDir, 'test.sqlite')
process.env.LOCAL_STORAGE_DIR = path.join(tmpDir, 'storage')

const { createLocalSupabaseServer } = await import('../scripts/local-supabase-server.mjs')

test('Local SQLite Supabase server enforces RLS, Storage, Course CRUD, and Enquiry lifecycle end-to-end', async (t) => {
  const server = createLocalSupabaseServer()
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const { port } = server.address()
  const baseUrl = `http://127.0.0.1:${port}`
  const publishableKey = 'sb_publishable_local_test'

  t.after(() => {
    server.close()
  })

  const anonClient = createClient(baseUrl, publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
  const nonAdminClient = createClient(baseUrl, publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
  const adminClient = createClient(baseUrl, publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })

  // 0. Browser CORS preflight permits all Supabase JS v2 headers including x-supabase-api-version & accept-profile
  const corsRes = await fetch(`${baseUrl}/auth/v1/token?grant_type=password`, {
    method: 'OPTIONS',
    headers: {
      Origin: 'http://localhost:5176',
      'Access-Control-Request-Method': 'POST',
      'Access-Control-Request-Headers':
        'apikey,authorization,content-type,x-client-info,x-supabase-api-version,accept-profile,content-profile,prefer,range',
    },
  })
  assert.equal(corsRes.status, 204)
  const allowHeaders = (corsRes.headers.get('access-control-allow-headers') || '').toLowerCase()
  assert.match(allowHeaders, /x-supabase-api-version/)
  assert.match(allowHeaders, /accept-profile/)
  assert.match(allowHeaders, /content-profile/)

  // 1. Anon sees 23 seeded published courses (including AI & Machine Learning) and modules
  const { data: pubCourses, error: pubErr } = await anonClient
    .from('courses')
    .select('id, title, slug, status, course_modules(*)')
    .order('display_order', { ascending: true })
  assert.equal(pubErr, null)
  assert.equal(pubCourses.length, 23)
  assert.equal(pubCourses[0].course_modules.length, 4)
  const aimlCourse = pubCourses.find((c) => c.slug === 'ai-and-machine-learning')
  assert.ok(aimlCourse)
  assert.equal(aimlCourse.course_modules.length, 4)

  // 2. Anon cannot read enquiries or write courses
  const { error: anonEnqErr } = await anonClient.from('enquiries').select('*')
  assert.ok(anonEnqErr, 'Anon must be blocked from reading enquiries')

  const { error: anonWriteErr } = await anonClient.from('courses').insert({
    title: 'Rogue Course',
    slug: 'rogue-course',
    short_description: 'Unauthorized insert',
    full_description: 'Should fail RLS',
    category: 'Basic Courses',
  })
  assert.ok(anonWriteErr, 'Anon must be blocked from creating courses')

  // 3. Invalid login rejected
  const { error: badLoginErr } = await nonAdminClient.auth.signInWithPassword({
    email: 'admin@prathambridge.local',
    password: 'WrongPassword123',
  })
  assert.ok(badLoginErr)

  // 4. Non-admin user login succeeds in Auth, but admin_profiles check returns null & writes are blocked
  const { data: nonAdminAuth, error: nonAdminLoginErr } = await nonAdminClient.auth.signInWithPassword({
    email: 'student@prathambridge.local',
    password: 'StudentTest@1234',
  })
  assert.equal(nonAdminLoginErr, null)
  assert.ok(nonAdminAuth.user)

  const { data: nonAdminProfile } = await nonAdminClient
    .from('admin_profiles')
    .select('id, role, is_active')
    .eq('id', nonAdminAuth.user.id)
    .maybeSingle()
  assert.equal(nonAdminProfile, null)

  const { error: nonAdminEnqErr } = await nonAdminClient.from('enquiries').select('*')
  assert.ok(nonAdminEnqErr, 'Non-admin user must be blocked from reading enquiries')

  // 5. Authorised Admin signs in and verifies admin_profiles
  const { data: adminAuth, error: adminLoginErr } = await adminClient.auth.signInWithPassword({
    email: 'admin@prathambridge.local',
    password: 'AdminTest@1234',
  })
  assert.equal(adminLoginErr, null)
  assert.ok(adminAuth.user)

  const { data: adminProfile, error: profileErr } = await adminClient
    .from('admin_profiles')
    .select('id, role, is_active')
    .eq('id', adminAuth.user.id)
    .maybeSingle()
  assert.equal(profileErr, null)
  assert.equal(adminProfile.is_active, true)
  assert.equal(adminProfile.role, 'super_admin')

  // 6. Admin uploads image to course-images bucket, anon cannot upload
  const pngBytes = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13])
  const pngBlob = new Blob([pngBytes], { type: 'image/png' })
  const { error: anonUploadErr } = await anonClient.storage
    .from('course-images')
    .upload('courses/rogue.png', pngBlob, { contentType: 'image/png' })
  assert.ok(anonUploadErr, 'Anon upload to Storage must be rejected')

  const { error: adminUploadErr } = await adminClient.storage
    .from('course-images')
    .upload('courses/test-banner.png', pngBlob, { contentType: 'image/png' })
  assert.equal(adminUploadErr, null)

  const { data: publicImgUrl } = anonClient.storage
    .from('course-images')
    .getPublicUrl('courses/test-banner.png')
  const imgFetch = await fetch(publicImgUrl.publicUrl)
  assert.equal(imgFetch.status, 200)

  // 7. Admin creates a draft course + module -> hidden from anon
  const { data: draftCourse, error: createErr } = await adminClient
    .from('courses')
    .insert({
      title: 'Edge AI Systems',
      slug: 'edge-ai-systems',
      short_description: 'Embedded inference and quantized neural networks.',
      full_description: 'Learn how to deploy quantized models to edge devices safely.',
      category: 'Other Specialized Courses',
      duration: '8 Weeks',
      eligibility: 'Final year engineering students',
      skill_level: 'Intermediate',
      course_image: 'courses/test-banner.png',
      technologies: ['Python', 'ONNX'],
      learning_outcomes: { objectives: ['Quantize models'], skills: ['Edge Deployment'] },
      featured: false,
      status: 'draft',
      display_order: 23,
    })
    .select('*')
    .single()
  assert.equal(createErr, null)
  assert.equal(draftCourse.status, 'draft')

  const { error: modErr } = await adminClient.from('course_modules').insert({
    course_id: draftCourse.id,
    module_title: 'Quantization Basics',
    module_description: 'INT8 & FP16 pipelines',
    lecture_topics: ['Post-training quantization'],
    projects: { assignment: 'Benchmark latency', items: ['Edge Classifier'] },
    display_order: 1,
  })
  assert.equal(modErr, null)

  const { data: anonDraftCheck } = await anonClient
    .from('courses')
    .select('id')
    .eq('slug', 'edge-ai-systems')
    .maybeSingle()
  assert.equal(anonDraftCheck, null, 'Draft courses must remain hidden from public visitors')

  // 8. Admin publishes the course -> immediately visible publicly
  const { error: pubUpdateErr } = await adminClient
    .from('courses')
    .update({ status: 'published' })
    .eq('id', draftCourse.id)
  assert.equal(pubUpdateErr, null)

  const { data: anonPublishedCheck } = await anonClient
    .from('courses')
    .select('id, title, course_modules(*)')
    .eq('slug', 'edge-ai-systems')
    .maybeSingle()
  assert.equal(anonPublishedCheck.title, 'Edge AI Systems')
  assert.equal(anonPublishedCheck.course_modules.length, 1)

  // 9. Public student submits enquiry via Edge Function; honeypot & duplicate are blocked
  const spamRes = await fetch(`${baseUrl}/functions/v1/submit-enquiry`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ botcheck: 'spam-bot' }),
  })
  assert.equal(spamRes.status, 400)

  const submitRes = await fetch(`${baseUrl}/functions/v1/submit-enquiry`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fullName: 'Riya Patel',
      email: 'riya@college.edu',
      phone: '+91 9876543210',
      college: 'Pune Tech Institute',
      courseId: draftCourse.id,
      course: 'Edge AI Systems',
      message: 'Interested in weekend batch dates for Edge AI.',
      consent: true,
      botcheck: '',
      sourcePage: '/contact',
    }),
  })
  const submitJson = await submitRes.json()
  assert.equal(submitRes.status, 200)
  assert.equal(submitJson.ok, true)

  // Duplicate submission blocked
  const dupRes = await fetch(`${baseUrl}/functions/v1/submit-enquiry`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fullName: 'Riya Patel',
      email: 'riya@college.edu',
      phone: '+91 9876543210',
      college: 'Pune Tech Institute',
      courseId: draftCourse.id,
      course: 'Edge AI Systems',
      message: 'Interested in weekend batch dates for Edge AI.',
      consent: true,
      botcheck: '',
      sourcePage: '/contact',
    }),
  })
  assert.equal(dupRes.status, 429)

  // 10. Admin lists enquiries, updates status & private notes
  const { data: enquiries, count: totalEnq, error: listEnqErr } = await adminClient
    .from('enquiries')
    .select('*', { count: 'exact' })
    .eq('status', 'New')
    .range(0, 14)
  assert.equal(listEnqErr, null)
  assert.equal(totalEnq, 1)
  assert.equal(enquiries[0].full_name, 'Riya Patel')

  const { data: updatedEnq, error: updEnqErr } = await adminClient
    .from('enquiries')
    .update({ status: 'Contacted', admin_notes: 'Called student at 4pm' })
    .eq('id', enquiries[0].id)
    .select('*')
    .single()
  assert.equal(updEnqErr, null)
  assert.equal(updatedEnq.status, 'Contacted')
  assert.equal(updatedEnq.admin_notes, 'Called student at 4pm')

  // 11. Deleting the course cascades modules while preserving the enquiry (course_id = null)
  const { error: delCourseErr } = await adminClient.from('courses').delete().eq('id', draftCourse.id)
  assert.equal(delCourseErr, null)

  const { data: preservedEnq } = await adminClient
    .from('enquiries')
    .select('id, course_id, course_name, status')
    .eq('id', updatedEnq.id)
    .single()
  assert.equal(preservedEnq.course_id, null, 'Deleting a course must NOT delete student enquiries')
  assert.equal(preservedEnq.course_name, 'Edge AI Systems')

  // Cleanup uploaded image & test enquiry
  await adminClient.storage.from('course-images').remove(['courses/test-banner.png'])
  await adminClient.from('enquiries').delete().eq('id', preservedEnq.id)

  // 12. Events RLS: Anon and non-admin cannot insert events or upload to event-images
  const { error: anonEventInsertErr } = await anonClient.from('events').insert({
    title: 'Rogue Hackathon',
    slug: 'rogue-hackathon',
    short_description: 'Unauthorized event insert',
    description: 'Should fail RLS immediately.',
    category: 'Hackathon',
    start_date: '2026-12-20',
  })
  assert.ok(anonEventInsertErr, 'Anon must be blocked from creating events')

  const { error: nonAdminEventUploadErr } = await nonAdminClient.storage
    .from('event-images')
    .upload('banners/unauthorized.png', pngBlob, { contentType: 'image/png' })
  assert.ok(nonAdminEventUploadErr, 'Non-admin must be blocked from uploading to event-images')

  // 13. Admin uploads banner & gallery images, creates Draft event + unpublished children
  const { error: bannerUploadErr } = await adminClient.storage
    .from('event-images')
    .upload('banners/test-event-banner.png', pngBlob, { contentType: 'image/png' })
  assert.equal(bannerUploadErr, null)

  const { error: galleryUploadErr } = await adminClient.storage
    .from('event-images')
    .upload('gallery/test-event-photo.png', pngBlob, { contentType: 'image/png' })
  assert.equal(galleryUploadErr, null)

  // Reject unsafe javascript: URL at DB level
  const { error: unsafeUrlErr } = await adminClient.from('events').insert({
    title: 'Unsafe Event URL Test',
    slug: 'unsafe-url-test',
    short_description: 'Tests protocol check.',
    description: 'Should be rejected by http/https check.',
    category: 'Workshop',
    start_date: '2026-12-22',
    registration_url: 'javascript:alert(1)',
  })
  assert.ok(unsafeUrlErr, 'Unsafe registration_url protocol must fail validation')

  const { data: createdEvent, error: createEventErr } = await adminClient
    .from('events')
    .insert({
      title: 'PrathamBridge Winter AI Hackathon',
      slug: 'winter-ai-hackathon-2026',
      short_description: 'Build applied AI solutions with mentor reviews in 24 hours.',
      description: 'Students team up to build real-world AI workflows and demo live prototypes.',
      category: 'Hackathon',
      banner_url: 'banners/test-event-banner.png',
      start_date: '2026-12-24',
      end_date: '2026-12-25',
      event_mode: 'Hybrid',
      venue: 'Innovation Hub Auditorium',
      registration_url: 'https://forms.example.com/winter-ai-hack',
      is_featured: true,
      status: 'Draft',
    })
    .select('*')
    .single()
  assert.equal(createEventErr, null)

  const { data: insertedGal, error: galInsErr } = await adminClient
    .from('event_gallery')
    .insert({
      event_id: createdEvent.id,
      image_url: 'gallery/test-event-photo.png',
      caption: 'Opening keynote hall',
      display_order: 1,
      is_published: false,
    })
    .select('*')
    .single()
  assert.equal(galInsErr, null)

  const { data: insertedRes, error: resInsErr } = await adminClient
    .from('event_results')
    .insert({
      event_id: createdEvent.id,
      winner_name: 'Team Horizon',
      position: '1st Place',
      description: 'Smart campus transit assistant',
      display_order: 1,
      is_published: false,
    })
    .select('*')
    .single()
  assert.equal(resInsErr, null)

  const { error: outUpsertErr } = await adminClient
    .from('event_outcomes')
    .upsert(
      {
        event_id: createdEvent.id,
        highlights: ['42 prototypes submitted'],
        results_summary: 'Strong turnout from 18 colleges.',
        resource_links: [{ label: 'Winning Decks', url: 'https://example.com/decks' }],
        is_published: false,
      },
      { onConflict: 'event_id' }
    )
  assert.equal(outUpsertErr, null)

  // Draft event and unpublished children are invisible to anon
  const { data: anonDraftList } = await anonClient.from('events').select('*')
  assert.equal(anonDraftList.length, 0)

  const { data: anonUnpublishedOutcomes } = await anonClient
    .from('event_outcomes')
    .select('*')
    .eq('event_id', createdEvent.id)
  assert.equal(anonUnpublishedOutcomes.length, 0)

  // 14. Admin publishes event as Registration Open (children still unpublished -> still hidden from anon!)
  const { error: publishEventErr } = await adminClient
    .from('events')
    .update({ status: 'Registration Open' })
    .eq('id', createdEvent.id)
  assert.equal(publishEventErr, null)

  const { data: anonPublishedEvent } = await anonClient
    .from('events')
    .select('*, event_gallery(*), event_results(*), event_outcomes(*)')
    .eq('slug', 'winter-ai-hackathon-2026')
    .maybeSingle()
  assert.equal(anonPublishedEvent.title, 'PrathamBridge Winter AI Hackathon')
  assert.equal(anonPublishedEvent.event_gallery.length, 0, 'Unpublished gallery must stay hidden')
  assert.equal(anonPublishedEvent.event_results.length, 0, 'Unpublished results must stay hidden')
  const hiddenOutcomes = Array.isArray(anonPublishedEvent.event_outcomes)
    ? anonPublishedEvent.event_outcomes
    : anonPublishedEvent.event_outcomes
      ? [anonPublishedEvent.event_outcomes]
      : []
  assert.equal(hiddenOutcomes.length, 0, 'Unpublished outcomes must stay hidden')

  // 15. Admin publishes outcomes, gallery, winners & marks Completed -> visible to anon
  await adminClient.from('event_gallery').update({ is_published: true }).eq('id', insertedGal.id)
  await adminClient.from('event_results').update({ is_published: true }).eq('id', insertedRes.id)
  await adminClient
    .from('event_outcomes')
    .update({ is_published: true })
    .eq('event_id', createdEvent.id)
  await adminClient.from('events').update({ status: 'Completed' }).eq('id', createdEvent.id)

  const { data: anonCompletedEvent } = await anonClient
    .from('events')
    .select('*, event_gallery(*), event_results(*), event_outcomes(*)')
    .eq('slug', 'winter-ai-hackathon-2026')
    .maybeSingle()
  assert.equal(anonCompletedEvent.status, 'Completed')
  assert.equal(anonCompletedEvent.event_gallery.length, 1)
  assert.equal(anonCompletedEvent.event_results.length, 1)
  assert.equal(anonCompletedEvent.event_results[0].winner_name, 'Team Horizon')
  const visibleOutcome = Array.isArray(anonCompletedEvent.event_outcomes)
    ? anonCompletedEvent.event_outcomes[0]
    : anonCompletedEvent.event_outcomes
  assert.equal(visibleOutcome.is_published, true)

  // 16. Deleting event cascades gallery, results, outcomes & Storage cleanup works
  const { error: delEventErr } = await adminClient.from('events').delete().eq('id', createdEvent.id)
  assert.equal(delEventErr, null)

  const { data: orphanOutcomes } = await adminClient
    .from('event_outcomes')
    .select('*')
    .eq('event_id', createdEvent.id)
  assert.equal(orphanOutcomes.length, 0)

  await adminClient.storage
    .from('event-images')
    .remove(['banners/test-event-banner.png', 'gallery/test-event-photo.png'])

  // 17. Partial Draft workflow: create Draft without start_date/description, associate created_by, update same ID, block premature publish
  const { data: savedPartialDraft, error: partialDraftErr } = await adminClient
    .from('events')
    .insert({
      title: 'Cloud Architecture Summit Draft',
      slug: 'cloud-architecture-summit-draft',
      short_description: '',
      description: '',
      category: 'Webinar',
      start_date: null,
      status: 'Draft',
      created_by: adminAuth.user.id,
    })
    .select('*')
    .single()
  assert.equal(partialDraftErr, null)
  assert.equal(savedPartialDraft.created_by, adminAuth.user.id)
  assert.equal(savedPartialDraft.status, 'Draft')

  // Draft stays invisible to anon and non-admin readers
  const { data: anonSeesPartialDraft } = await anonClient
    .from('events')
    .select('id')
    .eq('id', savedPartialDraft.id)
  assert.equal(anonSeesPartialDraft.length, 0)

  // Updating the same Draft ID adds data without creating duplicates
  const { data: updatedDraftRow, error: updateDraftErr } = await adminClient
    .from('events')
    .update({
      short_description: 'Deep dive into distributed microservices.',
      status: 'Draft',
    })
    .eq('id', savedPartialDraft.id)
    .select('*')
    .single()
  assert.equal(updateDraftErr, null)
  assert.equal(updatedDraftRow.id, savedPartialDraft.id)

  // Publishing while start_date & full description are still missing must fail validation
  const { error: prematurePublishErr } = await adminClient
    .from('events')
    .update({ status: 'Upcoming' })
    .eq('id', savedPartialDraft.id)
  assert.ok(prematurePublishErr, 'Incomplete draft must not publish without required fields')

  // Completing required fields allows clean publishing using the same Draft ID
  const { data: publishedFromDraft, error: publishDraftErr } = await adminClient
    .from('events')
    .update({
      description: 'Join senior engineers for live architecture patterns and Q&A.',
      start_date: '2026-12-28',
      status: 'Upcoming',
    })
    .eq('id', savedPartialDraft.id)
    .select('*')
    .single()
  assert.equal(publishDraftErr, null)
  assert.equal(publishedFromDraft.id, savedPartialDraft.id)
  assert.equal(publishedFromDraft.status, 'Upcoming')

  const { data: allSummitRows } = await adminClient
    .from('events')
    .select('id')
    .eq('slug', 'cloud-architecture-summit-draft')
  assert.equal(allSummitRows.length, 1, 'Publishing draft must reuse existing ID without duplicates')

  await adminClient.from('events').delete().eq('id', savedPartialDraft.id)

  // 18. Placements RLS, Empty Initial State, Storage Bucket, Draft Privacy, Publish/Unpublish, and Delete Cleanup
  const { data: initialPubPlacements, error: initialPlaceErr } = await anonClient
    .from('placements')
    .select('*')
  assert.equal(initialPlaceErr, null)
  assert.equal(initialPubPlacements.length, 0, 'Placements database must start completely empty')

  const { error: anonPlaceInsertErr } = await anonClient.from('placements').insert({
    name: 'Unauthorized Student',
    description: 'Should fail anon RLS check.',
    status: 'published',
  })
  assert.ok(anonPlaceInsertErr, 'Anon must be blocked from creating placements')

  const { error: nonAdminPlaceInsertErr } = await nonAdminClient.from('placements').insert({
    name: 'Unauthorized Student',
    description: 'Should fail non-admin RLS check.',
    status: 'published',
  })
  assert.ok(nonAdminPlaceInsertErr, 'Non-admin authenticated user must be blocked from creating placements')

  const { error: nonAdminPlaceUploadErr } = await nonAdminClient.storage
    .from('placement-images')
    .upload('students/unauthorized.png', pngBlob, { contentType: 'image/png' })
  assert.ok(nonAdminPlaceUploadErr, 'Non-admin must be blocked from uploading to placement-images')

  // Admin uploads photo and saves Draft placement
  const { error: adminPlaceUploadErr } = await adminClient.storage
    .from('placement-images')
    .upload('students/test-placement.png', pngBlob, { contentType: 'image/png' })
  assert.equal(adminPlaceUploadErr, null)

  const { data: draftPlacement, error: createPlaceErr } = await adminClient
    .from('placements')
    .insert({
      name: 'Test Placement Draft',
      description: 'Completed systems engineering cohort and mock interviews.',
      photo_url: 'students/test-placement.png',
      status: 'draft',
    })
    .select('*')
    .single()
  assert.equal(createPlaceErr, null)
  assert.equal(draftPlacement.status, 'draft')

  // Draft placement remains invisible to anon and non-admin readers
  const { data: anonPlaceDraftCheck } = await anonClient.from('placements').select('*')
  assert.equal(anonPlaceDraftCheck.length, 0, 'Draft placements must never appear publicly')

  const { data: nonAdminPlaceDraftCheck } = await nonAdminClient.from('placements').select('*')
  assert.equal(nonAdminPlaceDraftCheck.length, 0, 'Non-admin must never see draft placements')

  // Admin publishes placement -> public sees it
  const { data: publishedPlacement, error: pubPlaceErr } = await adminClient
    .from('placements')
    .update({ status: 'published', name: 'Test Placement Published' })
    .eq('id', draftPlacement.id)
    .select('*')
    .single()
  assert.equal(pubPlaceErr, null)
  assert.equal(publishedPlacement.status, 'published')

  const { data: anonPlacePublishedCheck } = await anonClient.from('placements').select('*')
  assert.equal(anonPlacePublishedCheck.length, 1)
  assert.equal(anonPlacePublishedCheck[0].name, 'Test Placement Published')

  // Admin unpublishes -> disappears from public view again
  const { error: unpubPlaceErr } = await adminClient
    .from('placements')
    .update({ status: 'draft' })
    .eq('id', draftPlacement.id)
  assert.equal(unpubPlaceErr, null)

  const { data: anonAfterUnpub } = await anonClient.from('placements').select('*')
  assert.equal(anonAfterUnpub.length, 0)

  // Admin deletes placement + removes storage object
  const { error: delPlaceErr } = await adminClient
    .from('placements')
    .delete()
    .eq('id', draftPlacement.id)
  assert.equal(delPlaceErr, null)

  await adminClient.storage.from('placement-images').remove(['students/test-placement.png'])
})
