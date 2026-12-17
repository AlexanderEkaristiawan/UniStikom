import { requireAdmin } from './_lib/auth.js'
import { adminAuth, db, FieldValue } from './_lib/firebaseAdmin.js'
import { httpError, ok, parseBody, withErrors } from './_lib/http.js'

export default withErrors('admin-user-status', async (req) => {
  const admin = await requireAdmin(req)
  const body = await parseBody(req)
  const uid = String(body.uid ?? '').trim()
  const status = String(body.status ?? '').trim()

  if (!uid || !['active', 'disabled'].includes(status)) {
    throw httpError(400, 'VALIDATION_ERROR', 'Valid user ID and status (active or disabled) are required.')
  }
  if (uid === admin.uid) {
    throw httpError(400, 'VALIDATION_ERROR', 'You cannot change your own account status.')
  }

  const userRef = db.collection('users').doc(uid)
  const userSnap = await userRef.get()
  if (!userSnap.exists) {
    throw httpError(404, 'NOT_FOUND', 'User not found.')
  }
  if (userSnap.data().role === 'admin') {
    throw httpError(403, 'FORBIDDEN', 'Cannot change the status of another admin account.')
  }

  const isDisabled = status === 'disabled'
  await adminAuth.updateUser(uid, { disabled: isDisabled })
  if (isDisabled) {
    await adminAuth.revokeRefreshTokens(uid)
  }

  await userRef.update({
    status,
    updatedAt: FieldValue.serverTimestamp()
  })

  if (isDisabled) {
    const volRef = db.collection('volunteers').doc(uid)
    const volSnap = await volRef.get()
    if (volSnap.exists) {
      await volRef.update({
        isActive: false,
        updatedAt: FieldValue.serverTimestamp()
      })
    }
  }

  return ok()
})
