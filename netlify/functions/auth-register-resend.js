import { db, FieldValue, Timestamp } from './_lib/firebaseAdmin.js'
import { registerOtpTemplate } from './_lib/emailTemplates.js'
import { httpError, ok, parseBody, withErrors } from './_lib/http.js'
import { sendMail } from './_lib/mailer.js'
import {
  emailKey,
  generateCode,
  hashCode,
  MAX_SENDS_PER_HOUR,
  OTP_TTL_MS,
  RESEND_COOLDOWN_MS
} from './_lib/otp.js'
import { maskEmail, validateEmail } from './_lib/validate.js'

const HOUR_MS = 60 * 60 * 1000

export default withErrors('auth-register-resend', async (req) => {
  const body = await parseBody(req)
  const email = validateEmail(body.email)
  const key = emailKey(email)
  const pendingRef = db.collection('pendingRegistrations').doc(key)
  const snap = await pendingRef.get()

  if (!snap.exists) {
    throw httpError(404, 'NOT_FOUND', 'No pending registration found for this email. Please register again.')
  }

  const data = snap.data()
  const now = Date.now()
  const lastSentMs = data.lastSentAt?.toMillis?.() ?? 0
  const diff = now - lastSentMs

  if (diff < RESEND_COOLDOWN_MS) {
    const retryAfterSec = Math.ceil((RESEND_COOLDOWN_MS - diff) / 1000)
    throw httpError(429, 'RESEND_TOO_SOON', `Please wait ${retryAfterSec}s before requesting another code.`, {
      retryAfterSec
    })
  }

  let sendCount = 1
  let windowStartMs = now
  const prevWindowStart = data.windowStart?.toMillis?.() ?? now
  if (now - prevWindowStart < HOUR_MS) {
    windowStartMs = prevWindowStart
    sendCount = (data.sendCount || 0) + 1
    if (sendCount > MAX_SENDS_PER_HOUR) {
      throw httpError(429, 'TOO_MANY_ATTEMPTS', 'Too many verification emails sent. Please try again in an hour.')
    }
  }

  const code = generateCode()
  const codeHash = hashCode(code, key)
  const expiresAt = Timestamp.fromMillis(now + OTP_TTL_MS)

  await pendingRef.update({
    codeHash,
    attempts: 0,
    sendCount,
    windowStart: Timestamp.fromMillis(windowStartMs),
    lastSentAt: FieldValue.serverTimestamp(),
    expiresAt
  })

  const baseUrl = (process.env.APP_BASE_URL || 'http://localhost:8888').replace(/\/$/, '')
  const verifyUrl = `${baseUrl}/verify-email?email=${encodeURIComponent(email)}`
  const mail = registerOtpTemplate({ code, verifyUrl })

  try {
    await sendMail({ to: email, ...mail })
  } catch (err) {
    console.error('[auth-register-resend] mailer error:', err?.message)
    throw httpError(502, 'EMAIL_SEND_FAILED', 'Could not send verification email. Please try again shortly.')
  }

  return ok({
    email,
    maskedEmail: maskEmail(email),
    expiresInSec: Math.floor(OTP_TTL_MS / 1000),
    resendAfterSec: Math.floor(RESEND_COOLDOWN_MS / 1000)
  })
})
