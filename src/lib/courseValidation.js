const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

export function validateCourseForm(values, modules = []) {
  const errors = {}

  const title = String(values.title || '').trim()
  if (!title) {
    errors.title = 'Course title is required.'
  } else if (title.length < 2 || title.length > 160) {
    errors.title = 'Course title must be between 2 and 160 characters.'
  }

  const slug = String(values.slug || '').trim().toLowerCase()
  if (!slug) {
    errors.slug = 'Course slug is required.'
  } else if (!SLUG_REGEX.test(slug) || slug.length < 2 || slug.length > 160) {
    errors.slug = 'Slug must use lowercase letters, numbers, and single hyphens only (e.g., java-fullstack).'
  }

  const category = String(values.category || '').trim()
  if (!category || category.length < 2 || category.length > 100) {
    errors.category = 'Please choose or enter a valid course category.'
  }

  const shortDesc = String(values.shortDescription || '').trim()
  if (!shortDesc) {
    errors.shortDescription = 'Short description is required.'
  } else if (shortDesc.length < 5 || shortDesc.length > 400) {
    errors.shortDescription = 'Short description must be between 5 and 400 characters.'
  }

  const fullDesc = String(values.fullDescription || '').trim()
  if (!fullDesc) {
    errors.fullDescription = 'Full description is required.'
  } else if (fullDesc.length < 10 || fullDesc.length > 8000) {
    errors.fullDescription = 'Full description must be between 10 and 8000 characters.'
  }

  const skillLevel = String(values.skillLevel || '').trim()
  if (!skillLevel || skillLevel.length < 2 || skillLevel.length > 100) {
    errors.skillLevel = 'Skill level must be between 2 and 100 characters.'
  }

  const displayOrder = Number(values.displayOrder)
  if (!Number.isInteger(displayOrder) || displayOrder < 0) {
    errors.displayOrder = 'Display order must be 0 or a positive whole number.'
  }

  const moduleErrors = {}
  modules.forEach((mod, idx) => {
    const modTitle = String(mod.title || '').trim()
    if (!modTitle || modTitle.length < 2 || modTitle.length > 200) {
      moduleErrors[idx] = 'Module title must be between 2 and 200 characters.'
    }
  })

  if (Object.keys(moduleErrors).length > 0) {
    errors.modules = moduleErrors
  }

  return errors
}
