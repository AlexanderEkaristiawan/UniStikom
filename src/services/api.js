import { auth } from './firebase'

export class ApiError extends Error {
  constructor(code, message, status = 400, extra = {}) {
    super(message)
    this.code = code
    this.status = status
    this.extra = extra
    this.userMessage = message
  }
}

export async function callFunction(name, payload = {}, { authenticated = false } = {}) {
  const headers = { 'Content-Type': 'application/json' }
  if (authenticated && auth.currentUser) {
    const token = await auth.currentUser.getIdToken()
    headers.Authorization = `Bearer ${token}`
  }

  let res
  try {
    res = await fetch(`/.netlify/functions/${name}`, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload)
    })
  } catch {
    throw new ApiError('NETWORK_ERROR', "Can't reach the server. Check your connection and try again.", 0)
  }

  let data = null
  try {
    data = await res.json()
  } catch {
    throw new ApiError('INTERNAL', 'Something went wrong. Please try again.', res.status)
  }

  if (!res.ok || !data?.ok) {
    const err = data?.error || {}
    throw new ApiError(
      err.code || 'INTERNAL',
      err.message || 'Something went wrong. Please try again.',
      res.status,
      err
    )
  }

  return data
}
