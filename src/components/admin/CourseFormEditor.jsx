import { useEffect, useState } from 'react'
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  CheckCircle2,
  Globe,
  ImagePlus,
  Loader2,
  Plus,
  Save,
  Trash2,
  Upload,
  X,
} from 'lucide-react'
import { DEFAULT_COURSE_CATEGORIES, SKILL_LEVEL_OPTIONS } from '../../constants/courses'
import { slugifyCourseTitle } from '../../lib/courseMapper'
import { validateCourseForm } from '../../lib/courseValidation'
import { resolveCourseImageUrl } from '../../lib/supabaseClient'
import { saveCourseWithModules, validateCourseImageFile } from '../../services/coursesService'
import { Button } from '../ui/Button'
import { AdminNotice, AdminPanel } from './AdminPrimitives'
import {
  ADMIN_LABEL_CLASS,
  ADMIN_SECTION_TITLE_CLASS,
  adminFieldClass,
} from './adminStyles'
import { cn } from '../../utils/cn'

function createEmptyModule() {
  return {
    localKey: `new-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    id: null,
    title: '',
    description: '',
    topics: [''],
    assignment: '',
    projects: [''],
  }
}

function buildInitialFormState(course) {
  if (!course) {
    return {
      title: '',
      slug: '',
      category: DEFAULT_COURSE_CATEGORIES[0],
      duration: '',
      eligibility: 'College students & graduates (track fit confirmed during counselling)',
      skillLevel: 'Beginner to Intermediate',
      shortDescription: '',
      fullDescription: '',
      technologies: [],
      learningObjectives: [''],
      skillsGained: [''],
      displayOrder: 0,
      featured: false,
      status: 'draft',
    }
  }

  return {
    title: course.title || '',
    slug: course.slug || '',
    category: course.category || DEFAULT_COURSE_CATEGORIES[0],
    duration: course.duration || '',
    eligibility: course.eligibility || '',
    skillLevel: course.skillLevel || 'Beginner to Intermediate',
    shortDescription: course.shortDescription || '',
    fullDescription: course.fullDescription || course.overview || '',
    technologies: [...(course.technologies || [])],
    learningObjectives:
      course.learningObjectives?.length > 0 ? [...course.learningObjectives] : [''],
    skillsGained: course.skillsGained?.length > 0 ? [...course.skillsGained] : [''],
    displayOrder: course.displayOrder ?? 0,
    featured: Boolean(course.featured),
    status: course.status || 'draft',
  }
}

function buildInitialModules(course) {
  if (!course?.curriculum || course.curriculum.length === 0) {
    return [createEmptyModule()]
  }
  return course.curriculum.map((mod, idx) => ({
    localKey: mod.id || `mod-${idx}`,
    id: mod.id || null,
    title: mod.title || '',
    description: mod.description || '',
    topics: mod.topics?.length > 0 ? [...mod.topics] : [''],
    assignment: mod.assignment || '',
    projects:
      mod.projects?.length > 0 ? [...mod.projects] : mod.project ? [mod.project] : [''],
  }))
}

export function CourseFormEditor({
  course = null,
  nextDisplayOrder = 1,
  onSaved,
  onCancel,
}) {
  const isEditing = Boolean(course?.id)
  const [values, setValues] = useState(() => {
    const initial = buildInitialFormState(course)
    if (!course) initial.displayOrder = nextDisplayOrder
    return initial
  })
  const [slugTouched, setSlugTouched] = useState(Boolean(course))
  const [customCategoryMode, setCustomCategoryMode] = useState(() =>
    course?.category ? !DEFAULT_COURSE_CATEGORIES.includes(course.category) : false
  )
  const [modules, setModules] = useState(() => buildInitialModules(course))
  const [techInput, setTechInput] = useState('')

  const [pendingImageFile, setPendingImageFile] = useState(null)
  const [pendingPreviewUrl, setPendingPreviewUrl] = useState('')
  const [removeExistingImage, setRemoveExistingImage] = useState(false)
  const [imageError, setImageError] = useState('')

  const [errors, setErrors] = useState({})
  const [savingTarget, setSavingTarget] = useState('') // '' | 'draft' | 'published'
  const [submitError, setSubmitError] = useState('')

  useEffect(() => {
    return () => {
      if (pendingPreviewUrl) {
        URL.revokeObjectURL(pendingPreviewUrl)
      }
    }
  }, [pendingPreviewUrl])

  const existingImageUrl =
    !removeExistingImage && course?.courseImage ? resolveCourseImageUrl(course.courseImage) : ''
  const previewSrc = pendingPreviewUrl || existingImageUrl

  const handleFieldChange = (field, nextVal) => {
    setValues((prev) => {
      const updated = { ...prev, [field]: nextVal }
      if (field === 'title' && !slugTouched) {
        updated.slug = slugifyCourseTitle(nextVal)
      }
      return updated
    })

    if (errors[field]) {
      setErrors((prev) => {
        const copy = { ...prev }
        delete copy[field]
        return copy
      })
    }
    if (submitError) setSubmitError('')
  }

  const handleAddTech = () => {
    const trimmed = techInput.trim()
    if (!trimmed) return
    if (!values.technologies.some((t) => t.toLowerCase() === trimmed.toLowerCase())) {
      setValues((prev) => ({ ...prev, technologies: [...prev.technologies, trimmed] }))
    }
    setTechInput('')
  }

  const handleRemoveTech = (techToRemove) => {
    setValues((prev) => ({
      ...prev,
      technologies: prev.technologies.filter((t) => t !== techToRemove),
    }))
  }

  const handleListItemChange = (field, index, nextVal) => {
    setValues((prev) => {
      const nextList = [...prev[field]]
      nextList[index] = nextVal
      return { ...prev, [field]: nextList }
    })
  }

  const handleAddListItem = (field) => {
    setValues((prev) => ({ ...prev, [field]: [...prev[field], ''] }))
  }

  const handleRemoveListItem = (field, index) => {
    setValues((prev) => {
      const nextList = prev[field].filter((_, i) => i !== index)
      return { ...prev, [field]: nextList.length > 0 ? nextList : [''] }
    })
  }

  const handleImageFileSelect = (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    const validationErr = validateCourseImageFile(file)
    if (validationErr) {
      setImageError(validationErr)
      event.target.value = ''
      return
    }
    setImageError('')
    setRemoveExistingImage(false)
    if (pendingPreviewUrl) {
      URL.revokeObjectURL(pendingPreviewUrl)
    }
    setPendingImageFile(file)
    setPendingPreviewUrl(URL.createObjectURL(file))
  }

  const updateModuleAt = (idx, updater) => {
    setModules((prev) => prev.map((mod, i) => (i === idx ? updater(mod) : mod)))
    if (errors.modules?.[idx]) {
      setErrors((prev) => {
        const nextModErrors = { ...(prev.modules || {}) }
        delete nextModErrors[idx]
        return { ...prev, modules: nextModErrors }
      })
    }
  }

  const moveModule = (idx, direction) => {
    const targetIdx = idx + direction
    if (targetIdx < 0 || targetIdx >= modules.length) return
    setModules((prev) => {
      const next = [...prev]
      const [moved] = next.splice(idx, 1)
      next.splice(targetIdx, 0, moved)
      return next
    })
    setErrors((prev) => (prev.modules ? { ...prev, modules: {} } : prev))
  }

  const removeModule = (idx) => {
    setModules((prev) => {
      const next = prev.filter((_, i) => i !== idx)
      return next.length > 0 ? next : [createEmptyModule()]
    })
    setErrors((prev) => (prev.modules ? { ...prev, modules: {} } : prev))
  }

  const handleSubmit = async (targetStatus) => {
    setSubmitError('')

    const activeModules = modules.filter(
      (mod) =>
        mod.title.trim() ||
        mod.description.trim() ||
        mod.assignment.trim() ||
        mod.topics.some((t) => t.trim()) ||
        mod.projects.some((p) => p.trim())
    )

    const parsedValues = {
      ...values,
      displayOrder: Number.parseInt(values.displayOrder, 10),
      status: targetStatus,
    }

    const validationErrors = validateCourseForm(parsedValues, activeModules)
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors)
      setSubmitError('Please fix the highlighted fields before saving.')
      return
    }

    setSavingTarget(targetStatus)
    try {
      const savedCourse = await saveCourseWithModules({
        courseId: course?.id || null,
        previousImagePath: course?.courseImage || '',
        formValues: parsedValues,
        modules: activeModules,
        pendingImageFile,
        removeExistingImage,
      })
      onSaved(savedCourse, targetStatus)
    } catch (err) {
      setSubmitError(err.message || 'Unable to save course. Please check your inputs and permissions.')
    } finally {
      setSavingTarget('')
    }
  }

  const errorTextClass = 'mt-1 text-xs text-[#DC2626]'
  const subLabelClass = 'block text-xs font-medium text-[var(--pb-eyebrow)]'
  const moduleInputClass =
    'mt-1 w-full min-w-0 rounded-xl border border-[var(--pb-border-strong)] bg-[var(--pb-card)] px-3 py-2 text-sm text-[var(--pb-ink)] placeholder:text-[var(--pb-muted-soft)] focus:border-[var(--pb-brand-text)] focus:ring-2 focus:ring-[var(--pb-brand-text)]/20'
  const skillLevelOptions =
    values.skillLevel && !SKILL_LEVEL_OPTIONS.includes(values.skillLevel)
      ? [values.skillLevel, ...SKILL_LEVEL_OPTIONS]
      : SKILL_LEVEL_OPTIONS

  return (
    <div className="space-y-6">
      {/* Top Action Header */}
      <AdminPanel className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center sm:p-6">
        <div className="flex min-w-0 items-center gap-3.5">
          <button
            type="button"
            onClick={onCancel}
            disabled={Boolean(savingTarget)}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--pb-border-strong)] bg-[var(--pb-card-subtle)] text-[var(--pb-ink)] transition-colors hover:border-[var(--pb-brand-text)] hover:text-[var(--pb-brand-text)] disabled:opacity-50 cursor-pointer"
            aria-label="Back to courses list"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <div className="min-w-0 flex-1">
            <h2 className={cn(ADMIN_SECTION_TITLE_CLASS, 'break-words')}>
              {isEditing ? `Edit Course: ${course.title}` : 'Create New Course'}
            </h2>
            <p className="text-xs text-[var(--pb-muted)]">
              Configure curriculum details, modules, and publication visibility.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            type="button"
            disabled={Boolean(savingTarget)}
            onClick={() => handleSubmit('draft')}
            variant="secondary"
            size="sm"
            className="rounded-full"
          >
            {savingTarget === 'draft' ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>Save as Draft</span>
          </Button>

          <Button
            type="button"
            disabled={Boolean(savingTarget)}
            onClick={() => handleSubmit('published')}
            variant="primary"
            size="sm"
            className="rounded-full"
          >
            {savingTarget === 'published' ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Globe className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{isEditing && course.status === 'published' ? 'Save & Keep Published' : 'Publish Course'}</span>
          </Button>
        </div>
      </AdminPanel>

      <AdminNotice type="error" message={submitError} onDismiss={() => setSubmitError('')} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Main Form */}
        <div className="space-y-6 lg:col-span-8">
          {/* Core Course Info */}
          <AdminPanel className="p-6">
            <h3 className={ADMIN_SECTION_TITLE_CLASS}>1. Course Information</h3>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="course-title" className={ADMIN_LABEL_CLASS}>
                  Course Title <span className="text-[#DC2626]">*</span>
                </label>
                <input
                  id="course-title"
                  type="text"
                  value={values.title}
                  onChange={(e) => handleFieldChange('title', e.target.value)}
                  placeholder="e.g., Generative AI Engineering"
                  aria-invalid={Boolean(errors.title)}
                  aria-describedby={errors.title ? 'course-title-error' : undefined}
                  className={adminFieldClass(errors.title)}
                />
                {errors.title && (
                  <p id="course-title-error" role="alert" className={errorTextClass}>
                    {errors.title}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="course-slug" className={ADMIN_LABEL_CLASS}>
                  URL Slug <span className="text-[#DC2626]">*</span>
                </label>
                <input
                  id="course-slug"
                  type="text"
                  value={values.slug}
                  onChange={(e) => {
                    setSlugTouched(true)
                    handleFieldChange('slug', e.target.value.toLowerCase())
                  }}
                  placeholder="e.g., generative-ai-engineering"
                  aria-invalid={Boolean(errors.slug)}
                  aria-describedby={errors.slug ? 'course-slug-error' : undefined}
                  className={adminFieldClass(errors.slug, 'font-mono text-xs')}
                />
                <p className="mt-1 break-all text-xs text-[var(--pb-muted-soft)]">
                  Public URL: /courses/{values.slug || 'course-slug'}
                </p>
                {errors.slug && (
                  <p id="course-slug-error" role="alert" className={errorTextClass}>
                    {errors.slug}
                  </p>
                )}
              </div>

              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label htmlFor="course-category" className={ADMIN_LABEL_CLASS}>
                    Category <span className="text-[#DC2626]">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setCustomCategoryMode((prev) => !prev)}
                    className="text-xs font-medium text-[var(--pb-brand-text)] hover:underline cursor-pointer"
                  >
                    {customCategoryMode ? 'Use standard list' : '+ Custom category'}
                  </button>
                </div>
                {customCategoryMode ? (
                  <input
                    id="course-category"
                    type="text"
                    value={values.category}
                    onChange={(e) => handleFieldChange('category', e.target.value)}
                    placeholder="Enter category name"
                    aria-invalid={Boolean(errors.category)}
                    aria-describedby={errors.category ? 'course-category-error' : undefined}
                    className={adminFieldClass(errors.category)}
                  />
                ) : (
                  <select
                    id="course-category"
                    value={values.category}
                    onChange={(e) => handleFieldChange('category', e.target.value)}
                    aria-invalid={Boolean(errors.category)}
                    aria-describedby={errors.category ? 'course-category-error' : undefined}
                    className={adminFieldClass(errors.category)}
                  >
                    {DEFAULT_COURSE_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                )}
                {errors.category && (
                  <p id="course-category-error" role="alert" className={errorTextClass}>
                    {errors.category}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="course-duration" className={ADMIN_LABEL_CLASS}>
                  Course Duration
                </label>
                <input
                  id="course-duration"
                  type="text"
                  value={values.duration}
                  onChange={(e) => handleFieldChange('duration', e.target.value)}
                  placeholder="e.g., 12 Weeks · Live + Labs"
                  className={adminFieldClass(false)}
                />
              </div>

              <div>
                <label htmlFor="course-skill-level" className={ADMIN_LABEL_CLASS}>
                  Skill Level <span className="text-[#DC2626]">*</span>
                </label>
                <select
                  id="course-skill-level"
                  value={
                    skillLevelOptions.includes(values.skillLevel)
                      ? values.skillLevel
                      : 'Beginner to Intermediate'
                  }
                  onChange={(e) => handleFieldChange('skillLevel', e.target.value)}
                  aria-invalid={Boolean(errors.skillLevel)}
                  aria-describedby={errors.skillLevel ? 'course-skill-level-error' : undefined}
                  className={adminFieldClass(errors.skillLevel)}
                >
                  {skillLevelOptions.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {lvl}
                    </option>
                  ))}
                </select>
                {errors.skillLevel && (
                  <p id="course-skill-level-error" role="alert" className={errorTextClass}>
                    {errors.skillLevel}
                  </p>
                )}
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="course-eligibility" className={ADMIN_LABEL_CLASS}>
                  Eligibility
                </label>
                <input
                  id="course-eligibility"
                  type="text"
                  value={values.eligibility}
                  onChange={(e) => handleFieldChange('eligibility', e.target.value)}
                  placeholder="e.g., College students & fresh graduates"
                  className={adminFieldClass(false)}
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="course-short-desc" className={ADMIN_LABEL_CLASS}>
                  Short Description <span className="text-[#DC2626]">*</span>
                </label>
                <textarea
                  id="course-short-desc"
                  rows={2}
                  maxLength={400}
                  value={values.shortDescription}
                  onChange={(e) => handleFieldChange('shortDescription', e.target.value)}
                  placeholder="Concise summary displayed on course cards (5–400 chars)"
                  aria-invalid={Boolean(errors.shortDescription)}
                  aria-describedby={errors.shortDescription ? 'course-short-desc-error' : undefined}
                  className={adminFieldClass(errors.shortDescription)}
                />
                {errors.shortDescription && (
                  <p id="course-short-desc-error" role="alert" className={errorTextClass}>
                    {errors.shortDescription}
                  </p>
                )}
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="course-full-desc" className={ADMIN_LABEL_CLASS}>
                  Full Overview Description{' '}
                  <span className="text-[#DC2626]">*</span>
                </label>
                <textarea
                  id="course-full-desc"
                  rows={4}
                  maxLength={8000}
                  value={values.fullDescription}
                  onChange={(e) => handleFieldChange('fullDescription', e.target.value)}
                  placeholder="Detailed description shown on the course detail page"
                  aria-invalid={Boolean(errors.fullDescription)}
                  aria-describedby={errors.fullDescription ? 'course-full-desc-error' : undefined}
                  className={adminFieldClass(errors.fullDescription)}
                />
                {errors.fullDescription && (
                  <p id="course-full-desc-error" role="alert" className={errorTextClass}>
                    {errors.fullDescription}
                  </p>
                )}
              </div>
            </div>
          </AdminPanel>

          {/* Technologies & Learning Outcomes */}
          <AdminPanel className="space-y-5 p-6">
            <h3 className={ADMIN_SECTION_TITLE_CLASS}>2. Technologies &amp; Learning Outcomes</h3>

            {/* Technologies */}
            <div>
              <label htmlFor="tech-input" className={ADMIN_LABEL_CLASS}>
                Technologies Covered
              </label>
              <div className="mt-1.5 flex items-center gap-2">
                <input
                  id="tech-input"
                  type="text"
                  value={techInput}
                  onChange={(e) => setTechInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      handleAddTech()
                    }
                  }}
                  placeholder="Type a technology (e.g., Spring Boot) and press Enter"
                  className={adminFieldClass(false, 'mt-0 min-w-0 flex-1')}
                />
                <Button type="button" onClick={handleAddTech} variant="secondary" size="sm" className="shrink-0">
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Add</span>
                </Button>
              </div>
              {values.technologies.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {values.technologies.map((tech) => (
                    <span
                      key={tech}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--pb-border)] bg-[var(--pb-card-subtle)] px-2.5 py-1 font-sans text-xs font-medium text-[var(--pb-ink)]"
                    >
                      <span>{tech}</span>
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

            {/* Learning Objectives */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className={ADMIN_LABEL_CLASS}>Learning Objectives</span>
                <button
                  type="button"
                  onClick={() => handleAddListItem('learningObjectives')}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--pb-brand-text)] hover:underline cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" /> Add Objective
                </button>
              </div>
              <div className="mt-2 space-y-2">
                {values.learningObjectives.map((obj, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={obj}
                      onChange={(e) =>
                        handleListItemChange('learningObjectives', idx, e.target.value)
                      }
                      aria-label={`Learning objective ${idx + 1}`}
                      placeholder={`Learning objective ${idx + 1}`}
                      className={adminFieldClass(false, 'mt-0 min-w-0 flex-1')}
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveListItem('learningObjectives', idx)}
                      aria-label={`Remove learning objective ${idx + 1}`}
                      className="shrink-0 rounded-xl p-2 text-[var(--pb-muted-soft)] hover:bg-rose-50 hover:text-[#DC2626] cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Skills Gained */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className={ADMIN_LABEL_CLASS}>Skills Students Gain</span>
                <button
                  type="button"
                  onClick={() => handleAddListItem('skillsGained')}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--pb-brand-text)] hover:underline cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" /> Add Skill
                </button>
              </div>
              <div className="mt-2 space-y-2">
                {values.skillsGained.map((skill, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={skill}
                      onChange={(e) => handleListItemChange('skillsGained', idx, e.target.value)}
                      aria-label={`Skill outcome ${idx + 1}`}
                      placeholder={`Skill outcome ${idx + 1}`}
                      className={adminFieldClass(false, 'mt-0 min-w-0 flex-1')}
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveListItem('skillsGained', idx)}
                      aria-label={`Remove skill outcome ${idx + 1}`}
                      className="shrink-0 rounded-xl p-2 text-[var(--pb-muted-soft)] hover:bg-rose-50 hover:text-[#DC2626] cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </AdminPanel>

          {/* Course Modules Builder */}
          <AdminPanel className="p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className={ADMIN_SECTION_TITLE_CLASS}>
                  3. Course Modules, Lectures &amp; Projects
                </h3>
                <p className="text-xs text-[var(--pb-muted)]">
                  Add structured curriculum modules rendered in the course accordion.
                </p>
              </div>
              <Button
                type="button"
                onClick={() => setModules((prev) => [...prev, createEmptyModule()])}
                variant="secondary"
                size="sm"
                className="rounded-full"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add Module</span>
              </Button>
            </div>

            <div className="mt-5 space-y-4">
              {modules.map((mod, mIdx) => (
                <div
                  key={mod.localKey}
                  className="rounded-2xl border border-[var(--pb-border)] bg-[var(--pb-card-subtle)] p-4 sm:p-5"
                >
                  <div className="flex items-center justify-between gap-3 border-b border-[var(--pb-border)] pb-3">
                    <span className="font-display text-xs font-semibold uppercase tracking-[0.12em] tabular-nums text-[var(--pb-eyebrow)]">
                      Module {String(mIdx + 1).padStart(2, '0')}
                    </span>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={mIdx === 0}
                        onClick={() => moveModule(mIdx, -1)}
                        aria-label={`Move module ${mIdx + 1} up`}
                        className="rounded-lg p-1.5 text-[var(--pb-muted)] hover:bg-[var(--pb-card)] disabled:opacity-35 cursor-pointer"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={mIdx === modules.length - 1}
                        onClick={() => moveModule(mIdx, 1)}
                        aria-label={`Move module ${mIdx + 1} down`}
                        className="rounded-lg p-1.5 text-[var(--pb-muted)] hover:bg-[var(--pb-card)] disabled:opacity-35 cursor-pointer"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeModule(mIdx)}
                        aria-label={`Delete module ${mIdx + 1}`}
                        className="rounded-lg p-1.5 text-[var(--pb-muted-soft)] hover:bg-rose-50 hover:text-[#DC2626] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="mt-4 space-y-3.5">
                    <div>
                      <label htmlFor={`module-${mod.localKey}-title`} className={subLabelClass}>
                        Module Title <span className="text-[#DC2626]">*</span>
                      </label>
                      <input
                        id={`module-${mod.localKey}-title`}
                        type="text"
                        value={mod.title}
                        onChange={(e) =>
                          updateModuleAt(mIdx, (prev) => ({ ...prev, title: e.target.value }))
                        }
                        placeholder="e.g., Core Java & OOP Design"
                        aria-invalid={Boolean(errors.modules?.[mIdx])}
                        className={moduleInputClass}
                      />
                      {errors.modules?.[mIdx] && (
                        <p role="alert" className={errorTextClass}>
                          {errors.modules[mIdx]}
                        </p>
                      )}
                    </div>

                    <div>
                      <label htmlFor={`module-${mod.localKey}-desc`} className={subLabelClass}>
                        Module Description
                      </label>
                      <textarea
                        id={`module-${mod.localKey}-desc`}
                        rows={2}
                        value={mod.description}
                        onChange={(e) =>
                          updateModuleAt(mIdx, (prev) => ({
                            ...prev,
                            description: e.target.value,
                          }))
                        }
                        placeholder="Optional concise summary of this module's focus"
                        className={moduleInputClass}
                      />
                    </div>

                    {/* Lecture Topics */}
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className={subLabelClass}>Lecture Topics</span>
                        <button
                          type="button"
                          onClick={() =>
                            updateModuleAt(mIdx, (prev) => ({
                              ...prev,
                              topics: [...prev.topics, ''],
                            }))
                          }
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--pb-brand-text)] hover:underline cursor-pointer"
                        >
                          <Plus className="h-3 w-3" aria-hidden="true" /> Add Topic
                        </button>
                      </div>
                      <div className="mt-1.5 space-y-2">
                        {mod.topics.map((topic, tIdx) => (
                          <div key={tIdx} className="flex items-center gap-2">
                            <input
                              type="text"
                              value={topic}
                              onChange={(e) =>
                                updateModuleAt(mIdx, (prev) => {
                                  const nextTopics = [...prev.topics]
                                  nextTopics[tIdx] = e.target.value
                                  return { ...prev, topics: nextTopics }
                                })
                              }
                              aria-label={`Module ${mIdx + 1} lecture topic ${tIdx + 1}`}
                              placeholder={`Lecture topic ${tIdx + 1}`}
                              className={cn(moduleInputClass, 'mt-0 min-w-0 flex-1 py-1.5')}
                            />
                            <button
                              type="button"
                              onClick={() =>
                                updateModuleAt(mIdx, (prev) => {
                                  const nextTopics = prev.topics.filter((_, i) => i !== tIdx)
                                  return {
                                    ...prev,
                                    topics: nextTopics.length > 0 ? nextTopics : [''],
                                  }
                                })
                              }
                              aria-label={`Remove lecture topic ${tIdx + 1}`}
                              className="shrink-0 rounded-lg p-1.5 text-[var(--pb-muted-soft)] hover:bg-rose-50 hover:text-[#DC2626] cursor-pointer"
                            >
                              <X className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Practical Assignment & Projects */}
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label htmlFor={`module-${mod.localKey}-assignment`} className={subLabelClass}>
                          Practical Assignment
                        </label>
                        <input
                          id={`module-${mod.localKey}-assignment`}
                          type="text"
                          value={mod.assignment}
                          onChange={(e) =>
                            updateModuleAt(mIdx, (prev) => ({
                              ...prev,
                              assignment: e.target.value,
                            }))
                          }
                          placeholder="e.g., OOP domain modeling drill"
                          className={moduleInputClass}
                        />
                      </div>

                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className={subLabelClass}>Practical Projects</span>
                          <button
                            type="button"
                            onClick={() =>
                              updateModuleAt(mIdx, (prev) => ({
                                ...prev,
                                projects: [...prev.projects, ''],
                              }))
                            }
                            className="inline-flex items-center gap-0.5 text-xs font-semibold text-[var(--pb-brand-text)] hover:underline cursor-pointer"
                          >
                            <Plus className="h-3 w-3" aria-hidden="true" /> Add Project
                          </button>
                        </div>
                        <div className="mt-1 space-y-2">
                          {mod.projects.map((proj, pIdx) => (
                            <div key={pIdx} className="flex items-center gap-1.5">
                              <input
                                type="text"
                                value={proj}
                                onChange={(e) =>
                                  updateModuleAt(mIdx, (prev) => {
                                    const nextProjects = [...prev.projects]
                                    nextProjects[pIdx] = e.target.value
                                    return { ...prev, projects: nextProjects }
                                  })
                                }
                                aria-label={`Module ${mIdx + 1} applied project ${pIdx + 1}`}
                                placeholder={`Applied project ${pIdx + 1}`}
                                className={cn(moduleInputClass, 'mt-0 min-w-0 flex-1')}
                              />
                              {mod.projects.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateModuleAt(mIdx, (prev) => ({
                                      ...prev,
                                      projects: prev.projects.filter((_, i) => i !== pIdx),
                                    }))
                                  }
                                  aria-label={`Remove applied project ${pIdx + 1}`}
                                  className="shrink-0 rounded-lg p-1.5 text-[var(--pb-muted-soft)] hover:bg-rose-50 hover:text-[#DC2626] cursor-pointer"
                                >
                                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                                </button>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </AdminPanel>
        </div>

        {/* Right Sidebar: Image Upload & Publishing Settings */}
        <aside className="space-y-6 lg:col-span-4">
          {/* Course Image Upload */}
          <AdminPanel className="p-6">
            <h3 className={ADMIN_SECTION_TITLE_CLASS}>Course Banner Image</h3>
            <p className="mt-1 text-xs text-[var(--pb-muted)]">
              16:9 image stored securely in Supabase Storage (PNG, JPG, WebP up to 5 MB).
            </p>

            <div className="mt-4 overflow-hidden rounded-xl border border-[var(--pb-border)] bg-[var(--pb-card-subtle)]">
              <div className="flex aspect-[16/9] w-full items-center justify-center">
                {previewSrc ? (
                  <img
                    src={previewSrc}
                    alt="Course preview"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex flex-col items-center gap-1.5 text-[var(--pb-muted-soft)]">
                    <ImagePlus className="h-7 w-7" aria-hidden="true" />
                    <span className="text-xs">No image selected</span>
                  </div>
                )}
              </div>
            </div>

            {imageError && (
              <p role="alert" className={cn(errorTextClass, 'mt-2.5')}>
                {imageError}
              </p>
            )}

            <div className="mt-4 flex flex-wrap gap-2">
              <label className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[var(--pb-border-strong)] bg-[var(--pb-card-subtle)] px-3.5 py-2 text-xs font-semibold text-[var(--pb-ink)] transition-colors hover:border-[var(--pb-brand-text)] hover:bg-[var(--pb-brand-tint)]">
                <Upload className="h-3.5 w-3.5 text-[var(--pb-brand-text)]" aria-hidden="true" />
                <span>{previewSrc ? 'Replace Image' : 'Upload Image'}</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleImageFileSelect}
                  className="sr-only"
                />
              </label>

              {previewSrc && (
                <button
                  type="button"
                  onClick={() => {
                    if (pendingPreviewUrl) {
                      URL.revokeObjectURL(pendingPreviewUrl)
                    }
                    setPendingPreviewUrl('')
                    setPendingImageFile(null)
                    setRemoveExistingImage(true)
                    setImageError('')
                  }}
                  className="inline-flex items-center gap-1 rounded-xl border border-[var(--pb-border)] bg-[var(--pb-card)] px-3 py-2 text-xs font-medium text-[#DC2626] hover:border-rose-300 hover:bg-rose-50 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Remove
                </button>
              )}
            </div>
          </AdminPanel>

          {/* Display & Status Settings */}
          <AdminPanel className="space-y-4 p-6">
            <h3 className={ADMIN_SECTION_TITLE_CLASS}>Catalogue Settings</h3>

            <div>
              <label htmlFor="course-display-order" className={ADMIN_LABEL_CLASS}>
                Display Order
              </label>
              <input
                id="course-display-order"
                type="number"
                min={0}
                step={1}
                value={values.displayOrder}
                onChange={(e) => handleFieldChange('displayOrder', e.target.value)}
                className={adminFieldClass(errors.displayOrder)}
              />
              <p className="mt-1 text-xs text-[var(--pb-muted-soft)]">
                Lower numbers appear first on the public Courses page.
              </p>
              {errors.displayOrder && <p className={errorTextClass}>{errors.displayOrder}</p>}
            </div>

            <label className="flex items-start gap-3 rounded-xl border border-[var(--pb-border)] bg-[var(--pb-card-subtle)] p-3.5 cursor-pointer">
              <input
                type="checkbox"
                checked={values.featured}
                onChange={(e) => handleFieldChange('featured', e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-[var(--pb-border-strong)] accent-[var(--pb-brand-text)]"
              />
              <div>
                <span className="block text-sm font-medium text-[var(--pb-ink)]">
                  Featured Program Track
                </span>
                <span className="block text-xs text-[var(--pb-muted)]">
                  Marks this track as featured within course listings.
                </span>
              </div>
            </label>

            {isEditing && (
              <div className="rounded-xl border border-[var(--pb-border)] bg-[var(--pb-card-subtle)] p-3.5 text-xs">
                <span className="font-semibold text-[var(--pb-ink)]">Current Status: </span>
                <span
                  className={cn(
                    'inline-flex items-center gap-1 font-semibold',
                    course.status === 'published'
                      ? 'text-emerald-700'
                      : 'text-amber-700'
                  )}
                >
                  {course.status === 'published' && <CheckCircle2 className="h-3.5 w-3.5" />}
                  {course.status === 'published' ? 'Published' : 'Draft'}
                </span>
              </div>
            )}
          </AdminPanel>
        </aside>
      </div>
    </div>
  )
}
