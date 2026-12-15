import { callFunction } from './api'

export function notifySafe(type, refId) {
  if (!type || !refId) return
  const run = () => callFunction('notify', { type, refId }, { authenticated: true })
  run().catch(() => {
    setTimeout(() => {
      run().catch(() => {})
    }, 2000)
  })
}
