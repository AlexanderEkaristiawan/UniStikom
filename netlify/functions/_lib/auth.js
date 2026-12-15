import { adminAuth } from './firebaseAdmin.js'
import { httpError } from './http.js'

export async function requireUser(req, { checkRevoked = false } = {}) {
  const h = req.headers.get('authorization') || ''
  const token = h.startsWith('Bearer ') ? h.slice(7).trim() : null
  if (!token) {
    throw httpError(401, 'UNAUTHENTICATED', 'Sign in required.')
  }
  let decoded
  try {
    decoded = await adminAuth.verifyIdToken(token, checkRevoked)
  } catch {
    throw httpError(401, 'UNAUTHENTICATED', 'Invalid or expired session. Please sign in again.')
  }
  if (decoded.mfa !== true) {
    throw httpError(403, 'FORBIDDEN', 'Two-factor sign-in required.')
  }
  return decoded
}

export async function requireAdmin(req) {
  const decoded = await requireUser(req, { checkRevoked: true })
  if (decoded.admin !== true) {
    throw httpError(403, 'FORBIDDEN', 'Admin access required.')
  }
  return decoded
}
