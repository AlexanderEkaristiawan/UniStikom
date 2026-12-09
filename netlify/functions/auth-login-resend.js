import { db, FieldValue, Timestamp } from './_lib/firebaseAdmin.js'
import { loginOtpTemplate } from './_lib/emailTemplates.js'
import { httpError, ok, parseBody, withErrors } from './_lib/http.js'
import { sendMail } from './_lib/mailer.js'
import {
  generateCode,
  hashCode,
  MAX_SENDS_PER_HOUR,
  OTP_TTL_MS,
  RESEND_COOLDOWN_MS
} from './_lib/otp.js'
import { maskEmail } from './_lib/validate.js'

const HOUR_MS = 60 * 60 * 1000

export default withErrors('auth-login-resend', async (req) => {
  const body = await parseBody(req)
  const challengeId = String(body.challengeId ?? '').trim()
  if (!challengeId) {
    throw httpError(400, 'VALIDATION_ERROR', 'Missing login challenge.')
  }

  const ref = db.collection('otpChallenges').doc(challengeId)
  const snap = await ref.get()
  if (!snap.exists) {
    throw httpError(404, 'NOT_FOUND', 'Login session expired. Please log in again.')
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
      throw httpError(429, 'TOO_MANY_ATTEMPTS', 'Too many login codes sent. Please try again in an hour.')
    }
  }

  const code = generateCode()
  const codeHash = hashCode(code, challengeId)

  await ref.update({
    codeHash,
    attempts: 0,
    sendCount,
    windowStart: Timestamp.fromMillis(windowStartMs),
    lastSentAt: FieldValue.serverTimestamp(),
    expiresAt: Timestamp.fromMillis(now + OTP_TTL_MS)
  })

  const mail = loginOtpTemplate({ code })
  try {
    await sendMail({ to: data.email, ...mail })
  } catch (err) {
    console.error('[auth-login-resend] mailer error:', err?.message)
    throw httpError(502, 'EMAIL_SEND_FAILED', 'Could not send login code. Please try again shortly.')
  }

  return ok({
    challengeId,
    maskedEmail: maskEmail(data.email),
    expiresInSec: Math.floor(OTP_TTL_MS / 1000),
    resendAfterSec: Math.floor(RESEND_COOLDOWN_MS / 1000)
  })
})
