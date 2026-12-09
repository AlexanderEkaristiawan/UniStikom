import { STUDENT_ID_PATTERN } from './constants'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function validateStudentId(val) {
  const clean = String(val ?? '').trim()
  if (!clean) return 'Student ID is required.'
  if (!new RegExp(STUDENT_ID_PATTERN).test(clean)) {
    return 'Student ID must be 6–9 digits starting with enrollment year (e.g. 260020123).'
  }
  return ''
}

export function validateFullName(val) {
  const clean = String(val ?? '').trim()
  if (clean.length < 2 || clean.length > 100) {
    return 'Full name must be between 2 and 100 characters.'
  }
  return ''
}

export function validateEmail(val) {
  const clean = String(val ?? '').trim().toLowerCase()
  if (!clean || !EMAIL_RE.test(clean) || clean.length > 254) {
    return 'Please enter a valid email address.'
  }
  return ''
}

export function validatePassword(val) {
  const s = String(val ?? '')
  if (s.length < 8) return 'Password must be at least 8 characters.'
  if (!/[A-Z]/.test(s)) return 'Include at least 1 uppercase letter.'
  if (!/[a-z]/.test(s)) return 'Include at least 1 lowercase letter.'
  if (!/[0-9]/.test(s)) return 'Include at least 1 number.'
  return ''
}

export function validateHttpsUrl(val) {
  const clean = String(val ?? '').trim()
  if (!clean) return ''
  if (clean.length > 300) return 'Meeting link must be 300 characters or fewer.'
  if (!clean.startsWith('https://')) return 'Meeting link must start with https://'
  return ''
}

export function mapErrorMessage(err) {
  if (!err) return 'Something went wrong. Please try again.'
  const code = err.code || ''
  if (code === 'permission-denied') return "You don't have permission to do that."
  if (code === 'unavailable' || /network|failed to fetch/i.test(err.message || '')) {
    return "Can't reach the server. Check your connection and try again."
  }
  if (err.userMessage) return err.userMessage
  if (typeof err.message === 'string' && err.message && !err.message.includes('FirebaseError')) {
    return err.message
  }
  return 'Something went wrong. Please try again.'
}
