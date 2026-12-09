import { adminAuth, db, FieldValue, Timestamp } from './_lib/firebaseAdmin.js'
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
import { maskEmail, validateEmail, validateFullName, validateStudentId } from './_lib/validate.js'

const HOUR_MS = 60 * 60 * 1000

export default withErrors('auth-register-start', async (req) => {
  const body = await parseBody(req)
  const studentId = validateStudentId(body.studentId)
  const fullName = validateFullName(body.fullName)
  const email = validateEmail(body.email)
  if (body.acceptConduct !== true) {
    throw httpError(400, 'VALIDATION_ERROR', 'You must agree to the Code of Conduct to register.')
  }

  const [byEmail, byStudentId] = await Promise.all([
    db.collection('users').where('email', '==', email).limit(1).get(),
    db.collection('users').where('studentId', '==', studentId).limit(1).get()
  ])

  if (!byEmail.empty || !byStudentId.empty) {
    throw httpError(409, 'ACCOUNT_EXISTS', 'An account already exists with this email or student ID.')
  }

  try {
    await adminAuth.getUserByEmail(email)
    throw httpError(409, 'ACCOUNT_EXISTS', 'An account already exists with this email or student ID.')
  } catch (err) {
    if (err.code === 'ACCOUNT_EXISTS') throw err
    if (err.code !== 'auth/user-not-found') throw err
  }

  const key = emailKey(email)
  const pendingRef = db.collection('pendingRegistrations').doc(key)
  const existingSnap = await pendingRef.get()
  const now = Date.now()

  let sendCount = 1
  let windowStartMs = now

  if (existingSnap.exists) {
    const data = existingSnap.data()
    const lastSentMs = data.lastSentAt?.toMillis?.() ?? 0
    const diff = now - lastSentMs
    if (diff < RESEND_COOLDOWN_MS) {
      const retryAfterSec = Math.ceil((RESEND_COOLDOWN_MS - diff) / 1000)
      throw httpError(429, 'RESEND_TOO_SOON', `Please wait ${retryAfterSec}s before requesting another code.`, {
        retryAfterSec
      })
    }

    const prevWindowStart = data.windowStart?.toMillis?.() ?? now
    if (now - prevWindowStart < HOUR_MS) {
      windowStartMs = prevWindowStart
      sendCount = (data.sendCount || 0) + 1
      if (sendCount > MAX_SENDS_PER_HOUR) {
        throw httpError(429, 'TOO_MANY_ATTEMPTS', 'Too many verification emails sent. Please try again in an hour.')
      }
    }
  }

  const code = generateCode()
  const codeHash = hashCode(code, key)
  const expiresAt = Timestamp.fromMillis(now + OTP_TTL_MS)

  await pendingRef.set({
    studentId,
    fullName,
    email,
    codeHash,
    attempts: 0,
    sendCount,
    windowStart: Timestamp.fromMillis(windowStartMs),
    lastSentAt: FieldValue.serverTimestamp(),
    expiresAt,
    createdAt: existingSnap.exists ? existingSnap.data().createdAt : FieldValue.serverTimestamp()
  })

  const baseUrl = (process.env.APP_BASE_URL || 'http://localhost:8888').replace(/\/$/, '')
  const verifyUrl = `${baseUrl}/verify-email?email=${encodeURIComponent(email)}`
  const mail = registerOtpTemplate({ code, verifyUrl })

  try {
    await sendMail({ to: email, ...mail })
  } catch (err) {
    console.error('[auth-register-start] mailer error:', err?.message)
    throw httpError(502, 'EMAIL_SEND_FAILED', 'Could not send verification email. Please try again shortly.')
  }

  return ok({
    email,
    maskedEmail: maskEmail(email),
    expiresInSec: Math.floor(OTP_TTL_MS / 1000),
    resendAfterSec: Math.floor(RESEND_COOLDOWN_MS / 1000)
  })
})
