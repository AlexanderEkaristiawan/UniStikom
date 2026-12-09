import { createHmac, createHash, randomInt, timingSafeEqual } from 'node:crypto'

export const OTP_TTL_MS = 10 * 60 * 1000
export const MAX_ATTEMPTS = 5
export const RESEND_COOLDOWN_MS = 60 * 1000
export const MAX_SENDS_PER_HOUR = 5
export const LOCKOUT_THRESHOLD = 5
export const LOCKOUT_MS = 15 * 60 * 1000

export const generateCode = () => String(randomInt(0, 1_000_000)).padStart(6, '0')

export const hashCode = (code, salt) =>
  createHmac('sha256', process.env.OTP_HMAC_SECRET || '')
    .update(`${salt}:${code}`)
    .digest('hex')

export const safeEqualHex = (a, b) => {
  if (typeof a !== 'string' || typeof b !== 'string') return false
  const A = Buffer.from(a, 'hex')
  const B = Buffer.from(b, 'hex')
  return A.length > 0 && A.length === B.length && timingSafeEqual(A, B)
}

export const emailKey = (email) =>
  createHash('sha256').update(email.trim().toLowerCase()).digest('hex')
