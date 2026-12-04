import { DEFAULT_COURSE_CATEGORIES } from '../constants/courses.js'
import { resolveCourseImageUrl } from './supabaseClient.js'

export function slugifyCourseTitle(input) {
  return String(input || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 160)
}

function normalizeStringArray(value) {
  if (!Array.isArray(value)) return []
  return value
    .map((item) => {
      if (typeof item === 'string') return item.trim()
      if (item && typeof item === 'object') {
        return String(item.title || item.name || item.label || '').trim()
      }
      return ''
    })
    .filter(Boolean)
}

function normalizeLearningOutcomes(rawOutcomes) {
  if (Array.isArray(rawOutcomes)) {
    return {
      objectives: normalizeStringArray(rawOutcomes),
      skills: [],
    }
  }
  if (rawOutcomes && typeof rawOutcomes === 'object') {
    return {
      objectives: normalizeStringArray(rawOutcomes.objectives),
      skills: normalizeStringArray(rawOutcomes.skills),
    }
  }
  return { objectives: [], skills: [] }
}

function normalizeModuleProjects(rawProjects) {
  if (Array.isArray(rawProjects)) {
    const items = normalizeStringArray(rawProjects)
    return {
      assignment: '',
      items,
      primaryProject: items[0] || '',
    }
  }
  if (rawProjects && typeof rawProjects === 'object') {
    const items = normalizeStringArray(rawProjects.items)
    const assignment = String(rawProjects.assignment || '').trim()
    return {
      assignment,
      items,
      primaryProject: items[0] || '',
    }
  }
  return { assignment: '', items: [], primaryProject: '' }
}

export function mapDbModuleToUi(mod, index = 0) {
  const topics = normalizeStringArray(mod?.lecture_topics)
  const { assignment, items, primaryProject } = normalizeModuleProjects(mod?.projects)

  return {
    id: mod?.id || `mod-${index + 1}`,
    courseId: mod?.course_id || null,
    code: String(index + 1).padStart(2, '0'),
    title: mod?.module_title || `Module ${index + 1}`,
    description: mod?.module_description || '',
    topics,
    assignment,
    projects: items,
    project: primaryProject,
    displayOrder: Number.isFinite(Number(mod?.display_order)) ? Number(mod.display_order) : index + 1,
    isPlaceholder: false,
  }
}

export function mapDbCourseToUi(row, modules = null) {
  if (!row) return null

  const rawModules = Array.isArray(modules)
    ? modules
    : Array.isArray(row.course_modules)
      ? row.course_modules
      : []

  const sortedModules = [...rawModules].sort((a, b) => {
    const orderDiff = (a.display_order ?? 0) - (b.display_order ?? 0)
    if (orderDiff !== 0) return orderDiff
    return String(a.created_at || '').localeCompare(String(b.created_at || ''))
  })

  const { objectives, skills } = normalizeLearningOutcomes(row.learning_outcomes)
  const technologies = normalizeStringArray(row.technologies)
  const resolvedBanner = resolveCourseImageUrl(row.course_image) || '/logo/prathambridge-mark.svg'
  const durationText = row.duration ? String(row.duration).trim() : ''

  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    category: row.category,
    featured: Boolean(row.featured),
    status: row.status || 'draft',
    displayOrder: Number.isFinite(Number(row.display_order)) ? Number(row.display_order) : 0,
    shortDescription: row.short_description || '',
    overview: row.full_description || '',
    fullDescription: row.full_description || '',
    duration: durationText || null,
    durationDisplay: durationText || 'Schedule shared on enquiry',
    eligibility:
      row.eligibility || 'College students & graduates (track fit confirmed during counselling)',
    skillLevel: row.skill_level || 'Beginner to Intermediate',
    courseImage: row.course_image || '',
    bannerImage: resolvedBanner,
    bannerAlt: `${row.title} — ${row.category} program visual`,
    technologies,
    learningObjectives: objectives,
    skillsGained: skills,
    curriculum: sortedModules.map((mod, idx) => mapDbModuleToUi(mod, idx)),
    moduleCount: sortedModules.length,
    isCurriculumPlaceholder: false,
    createdAt: row.created_at || null,
    updatedAt: row.updated_at || null,
  }
}

export function buildCourseCategoriesList(courses, { includeAll = true } = {}) {
  const present = new Set(
    (courses || []).map((course) => String(course?.category || '').trim()).filter(Boolean)
  )

  const ordered = DEFAULT_COURSE_CATEGORIES.filter((cat) => present.has(cat))
  const extras = [...present]
    .filter((cat) => !DEFAULT_COURSE_CATEGORIES.includes(cat))
    .sort((a, b) => a.localeCompare(b))

  const combined = [...ordered, ...extras]
  return includeAll ? ['All Programs', ...combined] : combined
}

export function buildCourseCategoryGroups(courses) {
  const categories = buildCourseCategoriesList(courses, { includeAll: false })
  return categories.map((category) => ({
    name: category,
    courses: courses.filter((course) => course.category === category),
  }))
}
