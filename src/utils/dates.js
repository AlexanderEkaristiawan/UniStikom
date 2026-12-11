import { toMin } from './availability'

const TZ = 'Asia/Makassar'

export const todayWita = () =>
  new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(new Date())

export const nowMinutesWita = () => {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: TZ,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23'
  }).formatToParts(new Date())
  const h = Number(parts.find((x) => x.type === 'hour')?.value ?? 0)
  const m = Number(parts.find((x) => x.type === 'minute')?.value ?? 0)
  return h * 60 + m
}

export const addDays = (dateStr, n) => {
  const d = new Date(`${dateStr}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

export const formatDate = (dateStr) => {
  if (!dateStr) return ''
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: 'UTC',
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  }).format(new Date(`${dateStr}T00:00:00Z`))
}

export const formatTimestamp = (ts) => {
  if (!ts) return '—'
  const date = typeof ts.toDate === 'function' ? ts.toDate() : new Date(ts)
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: TZ,
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23'
  }).format(date) + ' WITA'
}

export const isPastSlot = (dateStr, startHHmm) => {
  const today = todayWita()
  return dateStr < today || (dateStr === today && toMin(startHHmm) <= nowMinutesWita())
}

export const hasSessionStarted = (dateStr, startHHmm) => {
  const today = todayWita()
  return dateStr < today || (dateStr === today && toMin(startHHmm) <= nowMinutesWita())
}

export const timeOptions30Min = () => {
  const list = []
  for (let m = 7 * 60; m <= 21 * 60; m += 30) {
    const h = String(Math.floor(m / 60)).padStart(2, '0')
    const min = String(m % 60).padStart(2, '0')
    list.push(`${h}:${min}`)
  }
  return list
}
