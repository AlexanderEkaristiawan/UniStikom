import { randomUUID } from 'node:crypto'
import { db, FieldValue, Timestamp } from './_lib/firebaseAdmin.js'
import { loginOtpTemplate } from './_lib/emailTemplates.js'
import { httpError, ok, parseBody, withErrors } from './_lib/http.js'
import { sendMail } from './_lib/mailer.js'
import {
  emailKey,
  generateCode,
  hashCode,
  LOCKOUT_MS,
  LOCKOUT_THRESHOLD,
  OTP_TTL_MS,
  RESEND_COOLDOWN_MS
} from './_lib/otp.js'
import { maskEmail, validateEmail } from './_lib/validate.js'

export default withErrors('auth-login-start', async (req) => {
  const body = await parseBody(req)
  const email = validateEmail(body.email)
  const password = String(body.password ?? '')
  if (!password) {
    throw httpError(400, 'VALIDATION_ERROR', 'Please enter your password.')
  }

  const key = emailKey(email)
  const throttleRef = db.collection('authThrottle').doc(key)
  const throttleSnap = await throttleRef.get()
  const now = Date.now()

  if (throttleSnap.exists) {
    const lockedUntilMs = throttleSnap.data().lockedUntil?.toMillis?.() ?? 0
    if (lockedUntilMs > now) {
      const retryAfterSec = Math.ceil((lockedUntilMs - now) / 1000)
      throw httpError(429, 'ACCOUNT_LOCKED', 'Too many failed login attempts. Please try again later.', {
        retryAfterSec
      })
    }
  }

  const apiKey = process.env.VITE_FIREBASE_API_KEY
  if (!apiKey) {
    throw httpError(500, 'INTERNAL', 'Firebase API key is not configured.')
  }

  const baseUrl = (process.env.APP_BASE_URL || 'http://localhost:8888').replace(/\/$/, '')
  const restRes = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Referer: baseUrl
      },
      body: JSON.stringify({ email, password, returnSecureToken: false })
    }
  )
  const restData = await restRes.json()

  if (!restRes.ok) {
    const msg = restData?.error?.message || ''
    if (msg === 'USER_DISABLED') {
      throw httpError(403, 'ACCOUNT_DISABLED', 'Your account has been deactivated. Contact Student Affairs.')
    }

    const prevCount = throttleSnap.exists ? (throttleSnap.data().failedCount || 0) : 0
    const nextCount = prevCount + 1
    const update = {
      failedCount: nextCount,
      updatedAt: FieldValue.serverTimestamp(),
      lockedUntil: nextCount >= LOCKOUT_THRESHOLD ? Timestamp.fromMillis(now + LOCKOUT_MS) : null
    }
    await throttleRef.set(update)

    if (nextCount >= LOCKOUT_THRESHOLD) {
      throw httpError(429, 'ACCOUNT_LOCKED', 'Too many failed login attempts. Locked for 15 minutes.', {
        retryAfterSec: Math.floor(LOCKOUT_MS / 1000)
      })
    }
    throw httpError(401, 'INVALID_CREDENTIALS', 'Invalid email or password.')
  }

  if (throttleSnap.exists) {
    await throttleRef.delete()
  }

  const uid = restData.localId
  const userSnap = await db.collection('users').doc(uid).get()
  if (!userSnap.exists) {
    throw httpError(401, 'INVALID_CREDENTIALS', 'Invalid email or password.')
  }
  if (userSnap.data().status !== 'active') {
    throw httpError(403, 'ACCOUNT_DISABLED', 'Your account has been deactivated. Contact Student Affairs.')
  }

  const challengeId = randomUUID()
  const code = generateCode()
  const codeHash = hashCode(code, challengeId)

  await db.collection('otpChallenges').doc(challengeId).set({
    uid,
    email,
    codeHash,
    attempts: 0,
    sendCount: 1,
    windowStart: Timestamp.fromMillis(now),
    lastSentAt: FieldValue.serverTimestamp(),
    expiresAt: Timestamp.fromMillis(now + OTP_TTL_MS),
    createdAt: FieldValue.serverTimestamp()
  })

  const mail = loginOtpTemplate({ code })
  try {
    await sendMail({ to: email, ...mail })
  } catch (err) {
    console.error('[auth-login-start] mailer error:', err?.message)
    throw httpError(502, 'EMAIL_SEND_FAILED', 'Could not send login code. Please try again shortly.')
  }

  return ok({
    challengeId,
    maskedEmail: maskEmail(email),
    expiresInSec: Math.floor(OTP_TTL_MS / 1000),
    resendAfterSec: Math.floor(RESEND_COOLDOWN_MS / 1000)
  })
})
