import { initializeApp, cert, getApps } from 'firebase-admin/app'
import { getFirestore, FieldValue } from 'firebase-admin/firestore'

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

const CATEGORIES = [
  {
    id: 'academic',
    name: 'Academic Support',
    description: 'Help with studies and coursework',
    examples: ['Mathematics', 'Programming', 'Study techniques', 'Assignment guidance'],
    order: 1,
    active: true
  },
  {
    id: 'technology',
    name: 'Technology Support',
    description: 'Help with software and devices',
    examples: ['Software installation', 'Basic computer support', 'Productivity tools'],
    order: 2,
    active: true
  },
  {
    id: 'new_student',
    name: 'New Student Support',
    description: 'Settling in at STIKOM Bali',
    examples: ['Campus orientation', 'Navigating university facilities', 'Student life guidance'],
    order: 3,
    active: true
  },
  {
    id: 'general',
    name: 'General Student Support',
    description: 'General non-academic help and peer guidance',
    examples: ['General non-academic assistance', 'Student activities', 'Peer guidance'],
    order: 4,
    active: true
  }
]

async function main() {
  for (const cat of CATEGORIES) {
    const { id, ...data } = cat
    await db.collection('supportCategories').doc(id).set(
      {
        ...data,
        updatedAt: FieldValue.serverTimestamp()
      },
      { merge: true }
    )
    console.log(`Upserted category: ${id} (${data.name})`)
  }
  console.log('Done seeding supportCategories.')
  process.exit(0)
}

main().catch((err) => {
  console.error('Failed to seed categories:', err.message)
  process.exit(1)
})
