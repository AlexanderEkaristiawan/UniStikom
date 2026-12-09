import { adminAuth, db, FieldValue } from './_lib/firebaseAdmin.js'
import { httpError, ok, parseBody, withErrors } from './_lib/http.js'
import { hashCode, MAX_ATTEMPTS, safeEqualHex } from './_lib/otp.js'
import { validateOtpCode } from './_lib/validate.js'

export default withErrors('auth-login-verify', async (req) => {
  const body = await parseBody(req)
  const challengeId = String(body.challengeId ?? '').trim()
  if (!challengeId) {
    throw httpError(400, 'VALIDATION_ERROR', 'Missing login challenge.')
  }
  const code = validateOtpCode(body.code)

  const ref = db.collection('otpChallenges').doc(challengeId)

  const result = await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref)
    if (!snap.exists) {
      throw httpError(404, 'NOT_FOUND', 'Login session expired. Please log in again.')
    }
    const data = snap.data()
    const expiresMs = data.expiresAt?.toMillis?.() ?? 0
    if (Date.now() > expiresMs) {
      throw httpError(410, 'CODE_EXPIRED', 'This login code has expired. Please request a new one.')
    }

    const expectedHash = hashCode(code, challengeId)
    if (!safeEqualHex(expectedHash, data.codeHash)) {
      const nextAttempts = (data.attempts || 0) + 1
      if (nextAttempts >= MAX_ATTEMPTS) {
        tx.delete(ref)
        return { failedTooMany: true }
      }
      tx.update(ref, { attempts: nextAttempts })
      return { invalidCode: true, attemptsLeft: MAX_ATTEMPTS - nextAttempts }
    }

    tx.delete(ref)
    return { valid: true, uid: data.uid }
  })

  if (result.failedTooMany) {
    throw httpError(429, 'TOO_MANY_ATTEMPTS', 'Too many incorrect attempts. Please log in again.')
  }
  if (result.invalidCode) {
    throw httpError(400, 'INVALID_CODE', `Incorrect code. ${result.attemptsLeft} attempt(s) left.`, {
      attemptsLeft: result.attemptsLeft
    })
  }

  const userRef = db.collection('users').doc(result.uid)
  const userSnap = await userRef.get()
  if (!userSnap.exists || userSnap.data().status !== 'active') {
    throw httpError(403, 'ACCOUNT_DISABLED', 'Your account has been deactivated. Contact Student Affairs.')
  }

  await userRef.update({ lastLoginAt: FieldValue.serverTimestamp() })

  const claims = {
    mfa: true,
    ...(userSnap.data().role === 'admin' ? { admin: true } : {})
  }
  const customToken = await adminAuth.createCustomToken(result.uid, claims)
  return ok({ customToken })
})
