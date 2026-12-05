import { useEffect, useId, useRef, useState } from 'react'
import { ArrowLeft, ImagePlus, Loader2, Save, Send, Trash2, UploadCloud } from 'lucide-react'
import {
  ALLOWED_PLACEMENT_IMAGE_TYPES,
  validatePlacementForm,
  validatePlacementImageFile,
} from '../../lib/placementMapper'
import { savePlacement } from '../../services/placementsService'
import { Button } from '../ui/Button'
import { cn } from '../../utils/cn'
import { AdminNotice, AdminPanel } from './AdminPrimitives'
import {
  ADMIN_EYEBROW_CLASS,
  ADMIN_LABEL_CLASS,
  COURSE_STATUS_BADGE_CLASSES,
  adminFieldClass,
} from './adminStyles'

export function PlacementFormEditor({ placement = null, onCancel, onSaved }) {
  const isEditing = Boolean(placement?.id)
  const formId = useId()
  const photoInputId = `${formId}-photo`
  const nameInputId = `${formId}-name`
  const descriptionInputId = `${formId}-description`

  const [name, setName] = useState(() => placement?.name || '')
  const [description, setDescription] = useState(() => placement?.description || '')
  const [existingPhotoPath] = useState(() => placement?.photoPath || '')
  const [existingPhotoUrl] = useState(() => placement?.photoUrl || '')
  const [removeExistingPhoto, setRemoveExistingPhoto] = useState(false)
  const [selectedFile, setSelectedFile] = useState(null)
  const [previewUrl, setPreviewUrl] = useState('')
  const previewUrlRef = useRef('')

  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [savingStatus, setSavingStatus] = useState('') // '' | 'draft' | 'published'

  useEffect(() => {
    previewUrlRef.current = previewUrl
  }, [previewUrl])

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current)
      }
    }
  }, [])

  const displayedPhotoUrl = previewUrl || (!removeExistingPhoto ? existingPhotoUrl : '')
  const hasPhoto = Boolean(selectedFile || (!removeExistingPhoto && existingPhotoPath))
  const isSaving = Boolean(savingStatus)

  function handleFileChange(event) {
    const file = event.target.files?.[0] || null
    event.target.value = ''
    if (!file) return

    const validation = validatePlacementImageFile(file)
    if (!validation.valid) {
      setErrors((prev) => ({ ...prev, photo: validation.error }))
      return
    }

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl)
    }
    setPreviewUrl(URL.createObjectURL(file))
    setSelectedFile(file)
    setRemoveExistingPhoto(false)
    setErrors((prev) => ({ ...prev, photo: '' }))
    setSubmitError('')
  }

  function handleClearPhoto() {
    if (selectedFile) {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl)
      }
      setPreviewUrl('')
      setSelectedFile(null)
    } else if (existingPhotoPath || existingPhotoUrl) {
      setRemoveExistingPhoto(true)
    }
    setErrors((prev) => ({ ...prev, photo: '' }))
  }

  async function handleSave(targetStatus) {
    if (isSaving) return
    setSubmitError('')

    const nextErrors = validatePlacementForm(
      { name, description, hasPhoto },
      { targetStatus }
    )
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      return
    }

    setSavingStatus(targetStatus)
    try {
      const saved = await savePlacement({
        placementId: placement?.id || null,
        name,
        description,
        existingPhotoPath,
        removeExistingPhoto,
        imageFile: selectedFile,
        targetStatus,
      })
      onSaved?.(saved, targetStatus)
    } catch (err) {
      setSubmitError(err.message || 'Unable to save placement record right now.')
    } finally {
      setSavingStatus('')
    }
  }

  return (
    <div className="space-y-6">
      <AdminPanel className="p-6 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--pb-border)] pb-5">
          <div>
            <button
              type="button"
              disabled={isSaving}
              onClick={onCancel}
              className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--pb-brand-text)] hover:underline disabled:opacity-50 cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Back to Placements</span>
            </button>
            <p className={ADMIN_EYEBROW_CLASS}>
              {isEditing ? 'Edit Student Placement' : 'New Student Placement'}
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-2.5">
              <h2 className="font-display text-xl font-semibold tracking-[-0.02em] text-[var(--pb-ink)] sm:text-2xl">
                {isEditing ? placement.name : 'Add Student Placement'}
              </h2>
              {isEditing && (
                <span
                  className={cn(
                    'inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold',
                    placement.status === 'published'
                      ? COURSE_STATUS_BADGE_CLASSES.published
                      : COURSE_STATUS_BADGE_CLASSES.draft
                  )}
                >
                  {placement.status === 'published' ? 'Published' : 'Draft'}
                </span>
              )}
            </div>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault()
            handleSave('published')
          }}
          noValidate
          className="mt-6 space-y-6"
        >
          <AdminNotice
            type="error"
            message={submitError}
            onDismiss={() => setSubmitError('')}
          />

          {/* 1. Student Photo */}
          <div>
            <span className={ADMIN_LABEL_CLASS}>
              Student Photo{' '}
              <span className="text-xs font-normal text-[var(--pb-muted-soft)]">
                (Required for publishing · JPG, PNG, WebP up to 5 MB)
              </span>
            </span>

            <div className="mt-2 grid grid-cols-1 gap-4 sm:grid-cols-12 sm:items-center">
              <div className="sm:col-span-4 lg:col-span-3">
                <div className="flex aspect-square w-full max-w-[200px] items-center justify-center overflow-hidden rounded-2xl border border-[var(--pb-border)] bg-[var(--pb-card-subtle)]">
                  {displayedPhotoUrl ? (
                    <img
                      src={displayedPhotoUrl}
                      alt={name ? `${name} preview` : 'Selected student preview'}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex flex-col items-center gap-2 p-4 text-center text-[var(--pb-muted-soft)]">
                      <ImagePlus className="h-7 w-7" aria-hidden="true" />
                      <span className="text-xs font-medium">No photo selected</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-3 sm:col-span-8 lg:col-span-9">
                <label
                  htmlFor={photoInputId}
                  className={cn(
                    'flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed bg-[var(--pb-card-subtle)] px-5 py-6 text-center transition-colors focus-within:ring-2 focus-within:ring-[var(--pb-brand)] hover:border-[var(--pb-brand-text)] hover:bg-[var(--pb-card)]',
                    errors.photo ? 'border-[#DC2626]' : 'border-[var(--pb-border-strong)]'
                  )}
                >
                  <UploadCloud
                    className="h-6 w-6 text-[var(--pb-brand-text)]"
                    aria-hidden="true"
                  />
                  <span className="mt-2 font-display text-sm font-semibold text-[var(--pb-ink)]">
                    {displayedPhotoUrl ? 'Choose a different student photo' : 'Upload student photo'}
                  </span>
                  <span className="mt-1 text-xs text-[var(--pb-muted)]">
                    {selectedFile
                      ? `Selected: ${selectedFile.name}`
                      : 'Click to browse JPG, PNG, or WebP from your device (max 5 MB)'}
                  </span>
                  <input
                    id={photoInputId}
                    type="file"
                    accept={ALLOWED_PLACEMENT_IMAGE_TYPES.join(',')}
                    disabled={isSaving}
                    onChange={handleFileChange}
                    className="sr-only"
                  />
                </label>

                {displayedPhotoUrl && (
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={handleClearPhoto}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-100 disabled:opacity-50 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{selectedFile ? 'Clear selected file' : 'Remove photo'}</span>
                  </button>
                )}

                {errors.photo && (
                  <p role="alert" className="text-xs font-medium text-[#DC2626]">
                    {errors.photo}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* 2. Student Name */}
          <div>
            <label htmlFor={nameInputId} className={ADMIN_LABEL_CLASS}>
              Student Name
            </label>
            <input
              id={nameInputId}
              type="text"
              value={name}
              disabled={isSaving}
              onChange={(e) => {
                setName(e.target.value)
                if (errors.name) setErrors((prev) => ({ ...prev, name: '' }))
              }}
              maxLength={140}
              placeholder="e.g. Aarav Kulkarni"
              className={adminFieldClass(Boolean(errors.name))}
            />
            {errors.name && (
              <p role="alert" className="mt-1.5 text-xs font-medium text-[#DC2626]">
                {errors.name}
              </p>
            )}
          </div>

          {/* 3. Description */}
          <div>
            <div className="flex items-center justify-between gap-2">
              <label htmlFor={descriptionInputId} className={ADMIN_LABEL_CLASS}>
                Description
              </label>
              <span className="text-xs tabular-nums text-[var(--pb-muted-soft)]">
                {description.trim().length} / 1500
              </span>
            </div>
            <textarea
              id={descriptionInputId}
              rows={5}
              value={description}
              disabled={isSaving}
              onChange={(e) => {
                setDescription(e.target.value)
                if (errors.description) setErrors((prev) => ({ ...prev, description: '' }))
              }}
              maxLength={1500}
              placeholder="Describe the student's placement journey and outcome..."
              className={adminFieldClass(Boolean(errors.description), 'resize-y leading-relaxed')}
            />
            {errors.description && (
              <p role="alert" className="mt-1.5 text-xs font-medium text-[#DC2626]">
                {errors.description}
              </p>
            )}
          </div>

          {/* Actions: Save as Draft, Publish, Cancel */}
          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-[var(--pb-border)] pt-5">
            <Button
              type="button"
              variant="secondary"
              disabled={isSaving}
              onClick={onCancel}
              className="rounded-full"
            >
              Cancel
            </Button>

            <Button
              type="button"
              variant="secondary"
              disabled={isSaving}
              onClick={() => handleSave('draft')}
              className="rounded-full"
            >
              {savingStatus === 'draft' ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Saving Draft...</span>
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" aria-hidden="true" />
                  <span>Save as Draft</span>
                </>
              )}
            </Button>

            <Button
              type="submit"
              variant="primary"
              disabled={isSaving}
              className="rounded-full"
            >
              {savingStatus === 'published' ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Publishing...</span>
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" aria-hidden="true" />
                  <span>Publish</span>
                </>
              )}
            </Button>
          </div>
        </form>
      </AdminPanel>
    </div>
  )
}
