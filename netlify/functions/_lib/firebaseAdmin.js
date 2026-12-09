import { initializeApp, getApps, cert } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore, FieldValue, Timestamp } from 'firebase-admin/firestore'

function buildCredential() {
  // Preferred: full service account JSON as base64 (avoids OpenSSL newline issues)
  if (process.env.FIREBASE_SERVICE_ACCOUNT_B64) {
    const json = Buffer.from(process.env.FIREBASE_SERVICE_ACCOUNT_B64, 'base64').toString('utf8')
    return cert(JSON.parse(json))
  }
  // Fallback: individual fields
  return cert({
    projectId: process.env.FIREBASE_PROJECT_ID,
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
    privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n')
  })
}

const app = getApps()[0] ?? initializeApp({ credential: buildCredential() })

export const adminAuth = getAuth(app)
export const db = getFirestore(app)
export { FieldValue, Timestamp }
