import { httpError } from './http.js'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function normalizeEmail(email) {
  return String(email ?? '').trim().toLowerCase()
}

export function validateEmail(email) {
  const clean = normalizeEmail(email)
  if (!clean || clean.length > 254 || !EMAIL_RE.test(clean)) {
    throw httpError(400, 'VALIDATION_ERROR', 'Please enter a valid email address.')
  }
  const allowedRaw = (process.env.ALLOWED_EMAIL_DOMAINS || '').trim()
  if (allowedRaw) {
    const allowed = allowedRaw.split(',').map((d) => d.trim().toLowerCase()).filter(Boolean)
    const domain = clean.split('@')[1]
    if (allowed.length > 0 && !allowed.includes(domain)) {
      throw httpError(400, 'VALIDATION_ERROR', `Email domain must be one of: ${allowed.join(', ')}.`)
    }
  }
  return clean
}

export function validateStudentId(studentId) {
  const clean = String(studentId ?? '').trim()
  const patternStr = process.env.STUDENT_ID_PATTERN || '^[0-9]{6,9}$'
  const re = new RegExp(patternStr)
  if (!re.test(clean)) {
    throw httpError(
      400,
      'VALIDATION_ERROR',
      'Student ID must be 6 to 9 digits starting with your enrollment year (e.g. 260020123).'
    )
  }
  return clean
}

export function validateFullName(fullName) {
  const clean = String(fullName ?? '').trim()
  if (clean.length < 2 || clean.length > 100) {
    throw httpError(400, 'VALIDATION_ERROR', 'Full name must be between 2 and 100 characters.')
  }
  return clean
}

export function validatePassword(password) {
  const val = String(password ?? '')
  if (val.length < 8 || val.length > 128) {
    throw httpError(400, 'VALIDATION_ERROR', 'Password must be at least 8 characters long.')
  }
  if (!/[A-Z]/.test(val) || !/[a-z]/.test(val) || !/[0-9]/.test(val)) {
    throw httpError(
      400,
      'VALIDATION_ERROR',
      'Password must include at least 1 uppercase letter, 1 lowercase letter, and 1 number.'
    )
  }
  return val
}

export function validateOtpCode(code) {
  const clean = String(code ?? '').trim()
  if (!/^\d{6}$/.test(clean)) {
    throw httpError(400, 'VALIDATION_ERROR', 'Please enter the 6-digit verification code.')
  }
  return clean
}

export function maskEmail(email) {
  const clean = normalizeEmail(email)
  const [local, domain] = clean.split('@')
  if (!local || !domain) return '***'
  const visible = local.slice(0, Math.min(2, local.length))
  return `${visible}***@${domain}`
}
