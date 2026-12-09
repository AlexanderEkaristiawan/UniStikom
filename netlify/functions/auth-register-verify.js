import { adminAuth, db, FieldValue } from './_lib/firebaseAdmin.js'
import { httpError, ok, parseBody, withErrors } from './_lib/http.js'
import { emailKey, hashCode, MAX_ATTEMPTS, safeEqualHex } from './_lib/otp.js'
import { validateEmail, validateOtpCode, validatePassword } from './_lib/validate.js'

export default withErrors('auth-register-verify', async (req) => {
  const body = await parseBody(req)
  const email = validateEmail(body.email)
  const code = validateOtpCode(body.code)
  const password = validatePassword(body.password)

  const key = emailKey(email)
  const pendingRef = db.collection('pendingRegistrations').doc(key)

  const pendingData = await db.runTransaction(async (tx) => {
    const snap = await tx.get(pendingRef)
    if (!snap.exists) {
      throw httpError(404, 'NOT_FOUND', 'No pending registration found. Please register again.')
    }
    const data = snap.data()
    const expiresMs = data.expiresAt?.toMillis?.() ?? 0
    if (Date.now() > expiresMs) {
      throw httpError(410, 'CODE_EXPIRED', 'This verification code has expired. Please request a new one.')
    }

    const expectedHash = hashCode(code, key)
    if (!safeEqualHex(expectedHash, data.codeHash)) {
      const nextAttempts = (data.attempts || 0) + 1
      if (nextAttempts >= MAX_ATTEMPTS) {
        tx.delete(pendingRef)
        return { failedTooMany: true }
      }
      tx.update(pendingRef, { attempts: nextAttempts })
      return { invalidCode: true, attemptsLeft: MAX_ATTEMPTS - nextAttempts }
    }

    tx.delete(pendingRef)
    return { valid: true, studentId: data.studentId, fullName: data.fullName, email: data.email }
  })

  if (pendingData.failedTooMany) {
    throw httpError(429, 'TOO_MANY_ATTEMPTS', 'Too many incorrect attempts. Please register again.')
  }
  if (pendingData.invalidCode) {
    throw httpError(400, 'INVALID_CODE', `Incorrect code. ${pendingData.attemptsLeft} attempt(s) left.`, {
      attemptsLeft: pendingData.attemptsLeft
    })
  }

  const [byEmail, byStudentId] = await Promise.all([
    db.collection('users').where('email', '==', email).limit(1).get(),
    db.collection('users').where('studentId', '==', pendingData.studentId).limit(1).get()
  ])
  if (!byEmail.empty || !byStudentId.empty) {
    throw httpError(409, 'ACCOUNT_EXISTS', 'An account already exists with this email or student ID.')
  }

  let userRecord
  try {
    userRecord = await adminAuth.createUser({
      email,
      password,
      displayName: pendingData.fullName,
      emailVerified: true
    })
  } catch (err) {
    if (err.code === 'auth/email-already-exists') {
      throw httpError(409, 'ACCOUNT_EXISTS', 'An account already exists with this email or student ID.')
    }
    throw err
  }

  const uid = userRecord.uid
  const now = FieldValue.serverTimestamp()
  await db.collection('users').doc(uid).set({
    uid,
    studentId: pendingData.studentId,
    fullName: pendingData.fullName,
    email,
    role: 'student',
    status: 'active',
    programme: null,
    yearOfStudy: null,
    bio: '',
    isVolunteer: false,
    notifyByEmail: true,
    conductAcceptedAt: now,
    createdAt: now,
    updatedAt: now,
    lastLoginAt: now
  })

  const customToken = await adminAuth.createCustomToken(uid, { mfa: true })
  return ok({ customToken })
})
