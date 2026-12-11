export const DAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat']
export const DAY_ORDER = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']

export const dayKey = (dateStr) => DAYS[new Date(`${dateStr}T00:00:00Z`).getUTCDay()]

export const toMin = (t) => {
  const [h, m] = String(t).split(':').map(Number)
  return h * 60 + m
}

export const toHHmm = (min) =>
  `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`

export const overlaps = (aS, aE, bS, bE) => aS < bE && bS < aE

export const fitsAvailability = (availability = [], dateStr, startHHmm, durationMin) => {
  if (!dateStr || !startHHmm) return false
  const day = dayKey(dateStr)
  const s = toMin(startHHmm)
  const e = s + Number(durationMin)
  return availability.some((r) => r.day === day && toMin(r.start) <= s && e <= toMin(r.end))
}

export const isFree = (busy = [], startHHmm, durationMin) => {
  const s = toMin(startHHmm)
  const e = s + Number(durationMin)
  return !busy.some((b) => overlaps(s, e, toMin(b.startTime), toMin(b.endTime)))
}

export const addMinutes = (startHHmm, durationMin) => toHHmm(toMin(startHHmm) + Number(durationMin))

export const generateStartTimes = ({
  availability = [],
  dateStr,
  durationMin,
  busy = [],
  isToday = false,
  nowMin = 0,
  step = 30
}) => {
  if (!dateStr) return []
  const day = dayKey(dateStr)
  const out = []
  for (const r of availability.filter((x) => x.day === day)) {
    for (let s = toMin(r.start); s + Number(durationMin) <= toMin(r.end); s += step) {
      if (isToday && s < nowMin + 60) continue
      if (!busy.some((b) => overlaps(s, s + Number(durationMin), toMin(b.startTime), toMin(b.endTime)))) {
        out.push(toHHmm(s))
      }
    }
  }
  return [...new Set(out)].sort()
}

export const validateAvailabilityList = (availability = []) => {
  if (availability.length > 21) return 'Maximum 21 availability ranges allowed.'
  const byDay = {}
  for (const r of availability) {
    if (!DAY_ORDER.includes(r.day)) return 'Invalid day in availability.'
    const s = toMin(r.start)
    const e = toMin(r.end)
    if (Number.isNaN(s) || Number.isNaN(e) || e <= s) {
      return `End time must be after start time (${r.day.toUpperCase()}).`
    }
    if (s % 30 !== 0 || e % 30 !== 0) {
      return 'Availability times must use 30-minute intervals.'
    }
    byDay[r.day] ||= []
    byDay[r.day].push({ s, e })
  }
  for (const [day, ranges] of Object.entries(byDay)) {
    if (ranges.length > 3) return `Maximum 3 ranges per day (${day.toUpperCase()}).`
    ranges.sort((a, b) => a.s - b.s)
    for (let i = 1; i < ranges.length; i++) {
      if (ranges[i].s < ranges[i - 1].e) {
        return `Overlapping time ranges on ${day.toUpperCase()}.`
      }
    }
  }
  return ''
}
