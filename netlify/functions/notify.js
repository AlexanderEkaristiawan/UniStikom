import { AggregateField, FieldValue } from 'firebase-admin/firestore'
import { requireUser } from './_lib/auth.js'
import { notificationEmailTemplate } from './_lib/emailTemplates.js'
import { db } from './_lib/firebaseAdmin.js'
import { httpError, ok, parseBody, withErrors } from './_lib/http.js'
import { sendMail } from './_lib/mailer.js'

const VALID_TYPES = new Set([
  'request_created',
  'request_accepted',
  'request_rejected',
  'request_cancelled',
  'session_scheduled',
  'session_rescheduled',
  'session_cancelled',
  'session_completed',
  'feedback_submitted'
])

function modeLabel(mode) {
  return mode === 'f2f' ? 'Face-to-face' : 'Virtual'
}

export default withErrors('notify', async (req) => {
  const caller = await requireUser(req)
  const body = await parseBody(req)
  const type = String(body.type ?? '').trim()
  const refId = String(body.refId ?? '').trim()

  if (!VALID_TYPES.has(type) || !refId) {
    throw httpError(400, 'VALIDATION_ERROR', 'Invalid notification type or reference ID.')
  }

  let recipientId = ''
  let title = ''
  let notifBody = ''
  let link = ''
  let emailSubject = ''
  let summaryRows = []
  let updatedAtMillis = 0
  let volunteerIdForStats = null

  if (type.startsWith('request_')) {
    const reqSnap = await db.collection('supportRequests').doc(refId).get()
    if (!reqSnap.exists) throw httpError(404, 'NOT_FOUND', 'Request not found.')
    const r = reqSnap.data()
    updatedAtMillis = r.updatedAt?.toMillis?.() ?? Date.now()
    link = `/requests/${refId}`

    if (type === 'request_created') {
      if (r.status !== 'pending' || r.studentId !== caller.uid) {
        throw httpError(403, 'FORBIDDEN', 'Cannot send notification for this request state.')
      }
      recipientId = r.volunteerId
      title = 'New support request'
      notifBody = `${r.studentName} requested ${r.categoryName}: "${r.title}"`
      emailSubject = `New support request: ${r.title}`
      summaryRows = [
        ['Category', r.categoryName],
        ['Title', r.title],
        ['From', r.studentName],
        ['Preferred time', `${r.preferredDate} ${r.preferredStart} WITA (${r.durationMin} min)`],
        ['Mode', modeLabel(r.supportMode)]
      ]
    } else if (type === 'request_accepted') {
      if (r.status !== 'accepted' || r.volunteerId !== caller.uid) {
        throw httpError(403, 'FORBIDDEN', 'Cannot send notification for this request state.')
      }
      recipientId = r.studentId
      title = 'Request accepted'
      notifBody = `${r.volunteerName} accepted "${r.title}". You can now schedule a session.`
      emailSubject = 'Your request was accepted'
      summaryRows = [
        ['Category', r.categoryName],
        ['Title', r.title],
        ['Volunteer', r.volunteerName],
        ['Preferred time', `${r.preferredDate} ${r.preferredStart} WITA`],
        ['Mode', modeLabel(r.supportMode)]
      ]
    } else if (type === 'request_rejected') {
      if (r.status !== 'rejected' || r.volunteerId !== caller.uid) {
        throw httpError(403, 'FORBIDDEN', 'Cannot send notification for this request state.')
      }
      recipientId = r.studentId
      title = 'Request declined'
      notifBody = `${r.volunteerName} declined "${r.title}".`
      emailSubject = 'Your request was declined'
      summaryRows = [
        ['Category', r.categoryName],
        ['Title', r.title],
        ['Volunteer', r.volunteerName],
        ['Note', r.responseNote || 'No note provided']
      ]
    } else if (type === 'request_cancelled') {
      if (r.status !== 'cancelled' || r.studentId !== caller.uid) {
        throw httpError(403, 'FORBIDDEN', 'Cannot send notification for this request state.')
      }
      recipientId = r.volunteerId
      title = 'Request cancelled'
      notifBody = `${r.studentName} cancelled "${r.title}".`
      emailSubject = 'A support request was cancelled'
      summaryRows = [
        ['Category', r.categoryName],
        ['Title', r.title],
        ['Student', r.studentName],
        ['Reason', r.cancelReason || 'No reason provided']
      ]
    }
  } else {
    const sessSnap = await db.collection('sessions').doc(refId).get()
    if (!sessSnap.exists) throw httpError(404, 'NOT_FOUND', 'Session not found.')
    const s = sessSnap.data()
    const isParticipant = s.studentId === caller.uid || s.volunteerId === caller.uid
    if (!isParticipant) {
      throw httpError(403, 'FORBIDDEN', 'Not a participant of this session.')
    }
    const otherId = s.studentId === caller.uid ? s.volunteerId : s.studentId
    const otherName = s.studentId === caller.uid ? s.studentName : s.volunteerName
    updatedAtMillis = s.updatedAt?.toMillis?.() ?? Date.now()
    link = `/sessions/${refId}`

    if (type === 'session_scheduled') {
      if (s.status !== 'scheduled' || s.rescheduleCount !== 0) {
        throw httpError(403, 'FORBIDDEN', 'Cannot send notification for this session state.')
      }
      recipientId = otherId
      title = 'Session scheduled'
      notifBody = `${otherName} scheduled a ${s.categoryName} session on ${s.date} at ${s.startTime} WITA.`
      emailSubject = `Session scheduled for ${s.date} ${s.startTime} WITA`
      summaryRows = [
        ['Category', s.categoryName],
        ['Date & time', `${s.date} ${s.startTime}–${s.endTime} WITA`],
        ['Mode', modeLabel(s.supportMode)],
        ['With', otherName]
      ]
    } else if (type === 'session_rescheduled') {
      if (s.status !== 'scheduled' || (s.rescheduleCount || 0) < 1 || s.lastChangedBy !== caller.uid) {
        throw httpError(403, 'FORBIDDEN', 'Cannot send notification for this session state.')
      }
      recipientId = otherId
      title = 'Session rescheduled'
      notifBody = `${otherName} moved your ${s.categoryName} session to ${s.date} at ${s.startTime} WITA.`
      emailSubject = `Session moved to ${s.date} ${s.startTime} WITA`
      summaryRows = [
        ['Category', s.categoryName],
        ['New date & time', `${s.date} ${s.startTime}–${s.endTime} WITA`],
        ['Mode', modeLabel(s.supportMode)],
        ['Updated by', otherName]
      ]
    } else if (type === 'session_cancelled') {
      if (s.status !== 'cancelled' || s.cancelledBy !== caller.uid) {
        throw httpError(403, 'FORBIDDEN', 'Cannot send notification for this session state.')
      }
      recipientId = otherId
      title = 'Session cancelled'
      notifBody = `${otherName} cancelled the session on ${s.date} at ${s.startTime} WITA.`
      emailSubject = 'A support session was cancelled'
      summaryRows = [
        ['Category', s.categoryName],
        ['Original time', `${s.date} ${s.startTime} WITA`],
        ['Cancelled by', otherName],
        ['Reason', s.cancelReason || 'No reason provided']
      ]
    } else if (type === 'session_completed') {
      if (s.status !== 'completed' || s.volunteerId !== caller.uid) {
        throw httpError(403, 'FORBIDDEN', 'Cannot send notification for this session state.')
      }
      recipientId = s.studentId
      volunteerIdForStats = s.volunteerId
      title = 'Session completed — leave feedback'
      notifBody = `${s.volunteerName} marked your session on ${s.date} as completed. Share your feedback!`
      emailSubject = 'How was your support session?'
      summaryRows = [
        ['Category', s.categoryName],
        ['Date & time', `${s.date} ${s.startTime}–${s.endTime} WITA`],
        ['Volunteer', s.volunteerName]
      ]
    } else if (type === 'feedback_submitted') {
      if (s.studentId !== caller.uid) {
        throw httpError(403, 'FORBIDDEN', 'Only the student can trigger feedback notification.')
      }
      const fbSnap = await db.collection('feedback').doc(refId).get()
      if (!fbSnap.exists) {
        throw httpError(403, 'FORBIDDEN', 'Feedback does not exist.')
      }
      const fb = fbSnap.data()
      updatedAtMillis = fb.createdAt?.toMillis?.() ?? updatedAtMillis
      recipientId = s.volunteerId
      volunteerIdForStats = s.volunteerId
      title = 'New feedback received'
      notifBody = `${s.studentName} rated your session ${fb.rating}/5.`
      emailSubject = `You received feedback (${fb.rating}/5)`
      summaryRows = [
        ['Category', s.categoryName],
        ['Rating', `${fb.rating} / 5`],
        ['Comment', fb.comment || 'No written comment'],
        ['Student', s.studentName]
      ]
    }
  }

  // Recompute volunteer stats when applicable (idempotent)
  if (type === 'session_completed' && volunteerIdForStats) {
    const countSnap = await db
      .collection('sessions')
      .where('volunteerId', '==', volunteerIdForStats)
      .where('status', '==', 'completed')
      .count()
      .get()
    await db
      .collection('volunteers')
      .doc(volunteerIdForStats)
      .set({ completedCount: countSnap.data().count, updatedAt: FieldValue.serverTimestamp() }, { merge: true })
  }

  if (type === 'feedback_submitted' && volunteerIdForStats) {
    const aggSnap = await db
      .collection('feedback')
      .where('volunteerId', '==', volunteerIdForStats)
      .aggregate({
        ratingCount: AggregateField.count(),
        ratingSum: AggregateField.sum('rating')
      })
      .get()
    const { ratingCount = 0, ratingSum = 0 } = aggSnap.data()
    const ratingAvg = ratingCount > 0 ? Math.round((ratingSum / ratingCount) * 10) / 10 : 0
    await db
      .collection('volunteers')
      .doc(volunteerIdForStats)
      .set({ ratingCount, ratingSum, ratingAvg, updatedAt: FieldValue.serverTimestamp() }, { merge: true })
  }

  // Dedupe notification creation
  const dedupeKey = `${type}_${refId}_${updatedAtMillis}`
  try {
    await db.collection('notificationLog').doc(dedupeKey).create({
      createdAt: FieldValue.serverTimestamp()
    })
  } catch (err) {
    if (err.code === 6 || /ALREADY_EXISTS/i.test(err.message || '')) {
      return ok({ emailSent: false, deduped: true })
    }
    throw err
  }

  await db.collection('notifications').add({
    userId: recipientId,
    type,
    title,
    body: notifBody,
    link,
    refId,
    read: false,
    createdAt: FieldValue.serverTimestamp()
  })

  let emailSent = false
  const recipientSnap = await db.collection('users').doc(recipientId).get()
  if (recipientSnap.exists) {
    const u = recipientSnap.data()
    if (u.notifyByEmail !== false && u.email) {
      const baseUrl = (process.env.APP_BASE_URL || 'http://localhost:8888').replace(/\/$/, '')
      const mail = notificationEmailTemplate({
        subject: emailSubject,
        title,
        summaryRows,
        ctaUrl: `${baseUrl}${link}`
      })
      try {
        await sendMail({ to: u.email, ...mail })
        emailSent = true
      } catch (err) {
        console.warn('[notify] email send failed:', err?.message)
      }
    }
  }

  return ok({ emailSent })
})
