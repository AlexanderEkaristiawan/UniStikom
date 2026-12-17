import { initializeApp, cert, getApps } from 'firebase-admin/app'
import { getFirestore, FieldValue } from 'firebase-admin/firestore'

const emailArg = process.argv[2]?.trim().toLowerCase()
if (!emailArg) {
  console.error('Usage: npm run make-admin -- someone@example.com')
  process.exit(1)
}

const projectId = process.env.FIREBASE_PROJECT_ID
const clientEmail = process.env.FIREBASE_CLIENT_EMAIL
const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n')

if (!projectId || !clientEmail || !privateKey) {
  console.error('Missing FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, or FIREBASE_PRIVATE_KEY in .env')
  process.exit(1)
}

const app = getApps()[0] ?? initializeApp({
  credential: cert({ projectId, clientEmail, privateKey })
})
const db = getFirestore(app)

async function main() {
  const snap = await db.collection('users').where('email', '==', emailArg).limit(1).get()
  if (snap.empty) {
    console.error(`No user found in Firestore with email: ${emailArg}. Register through the app first.`)
    process.exit(1)
  }

  const doc = snap.docs[0]
  await doc.ref.update({
    role: 'admin',
    updatedAt: FieldValue.serverTimestamp()
  })

  console.log(`Promoted ${emailArg} (uid: ${doc.id}) to admin. They must log out and back in for the admin claim to apply.`)
  process.exit(0)
}

main().catch((err) => {
  console.error('Failed to promote user:', err.message)
  process.exit(1)
})
