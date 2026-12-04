const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const PHONE_DIGITS_REGEX = /^[+\d][\d\s()-]{6,22}$/

/**
 * Validates the student enquiry form fields and returns a field-keyed error map.
 * Constraints match PostgreSQL CHECK bounds in public.enquiries.
 */
export function validateEnquiryForm(values) {
  const errors = {}

  const fullName = (values.fullName || '').trim()
  if (!fullName) {
    errors.fullName = 'Please enter your full name.'
  } else if (fullName.length < 2) {
    errors.fullName = 'Full name must be at least 2 characters.'
  } else if (fullName.length > 120) {
    errors.fullName = 'Full name must not exceed 120 characters.'
  }

  const email = (values.email || '').trim()
  if (!email) {
    errors.email = 'Please enter your email address.'
  } else if (email.length > 254 || !EMAIL_REGEX.test(email)) {
    errors.email = 'Please enter a valid email address (e.g., name@college.edu).'
  }

  const phone = (values.phone || '').trim()
  const digitCount = phone.replace(/\D/g, '').length
  if (!phone) {
    errors.phone = 'Please enter your phone number.'
  } else if (!PHONE_DIGITS_REGEX.test(phone) || digitCount < 10 || digitCount > 15) {
    errors.phone = 'Please enter a valid 10 to 15 digit phone number.'
  }

  const college = (values.college || '').trim()
  if (!college) {
    errors.college = 'Please enter your college or university name.'
  } else if (college.length < 2) {
    errors.college = 'College name must be at least 2 characters.'
  } else if (college.length > 200) {
    errors.college = 'College name must not exceed 200 characters.'
  }

  const course = (values.course || '').trim()
  if (!course) {
    errors.course = 'Please select the program you are interested in.'
  }

  const message = (values.message || '').trim()
  if (!message) {
    errors.message = 'Please tell us briefly about your learning goals or questions.'
  } else if (message.length < 10) {
    errors.message = 'Please enter at least 10 characters so our team can assist you properly.'
  } else if (message.length > 2000) {
    errors.message = 'Message must not exceed 2000 characters.'
  }

  if (!values.consent) {
    errors.consent = 'Please accept the privacy notice so we can respond to your enquiry.'
  }

  return errors
}
