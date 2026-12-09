export const APP_NAME = import.meta.env.VITE_APP_NAME || 'UniStikom'
export const SUPPORT_EMAIL = import.meta.env.VITE_SUPPORT_EMAIL || 'uni_studentaffairs@uni.com'
export const STUDENT_ID_PATTERN = import.meta.env.VITE_STUDENT_ID_PATTERN || '^[0-9]{6,9}$'

export const DURATIONS = [30, 60, 90, 120]

export const SUPPORT_MODES = [
  { value: 'virtual', label: 'Virtual (online)' },
  { value: 'f2f', label: 'Face-to-face (campus)' }
]

export const DAY_LABELS = {
  mon: 'Monday',
  tue: 'Tuesday',
  wed: 'Wednesday',
  thu: 'Thursday',
  fri: 'Friday',
  sat: 'Saturday',
  sun: 'Sunday'
}

export const DAY_SHORT = {
  mon: 'Mon',
  tue: 'Tue',
  wed: 'Wed',
  thu: 'Thu',
  fri: 'Fri',
  sat: 'Sat',
  sun: 'Sun'
}

export const STATIC_CATEGORIES = [
  {
    id: 'academic',
    name: 'Academic Support',
    description: 'Help with studies and coursework',
    examples: ['Mathematics', 'Programming', 'Study techniques', 'Assignment guidance']
  },
  {
    id: 'technology',
    name: 'Technology Support',
    description: 'Help with software and devices',
    examples: ['Software installation', 'Basic computer support', 'Productivity tools']
  },
  {
    id: 'new_student',
    name: 'New Student Support',
    description: 'Settling in at STIKOM Bali',
    examples: ['Campus orientation', 'Navigating university facilities', 'Student life guidance']
  },
  {
    id: 'general',
    name: 'General Student Support',
    description: 'General non-academic help and peer guidance',
    examples: ['General non-academic assistance', 'Student activities', 'Peer guidance']
  }
]

export const PAGE_SIZE = 20
export const MAX_OPEN_REQUESTS = 5
export const MAX_RESCHEDULES = 3
