// Parsers for dates and times typed by hand (DatePicker, TimeInput).

const pad = n => String(n).padStart(2, '0')

/**
 * Reads a typed date. Day first, as written in India: 14-12-2026, 14/12/2026, 14.12.2026,
 * 4-1-2027 and 14-12-26 all work, and so does year first (2026-12-14).
 * Returns "YYYY-MM-DD" for a real calendar date, otherwise null.
 */
export function parseTypedDate(text) {
  const clean = String(text || '').trim()
  let day, month, year
  let match = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/.exec(clean)

  if (match) {
    ;[, year, month, day] = match.map(Number)
  } else {
    match = /^(\d{1,2})[-/. ](\d{1,2})[-/. ](\d{2}|\d{4})$/.exec(clean)
    if (!match) return null
    ;[, day, month, year] = match.map(Number)
    if (year < 100) year += 2000
  }

  const date = new Date(year, month - 1, day)
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    return null
  }
  return `${year}-${pad(month)}-${pad(day)}`
}

/**
 * Reads a typed time and returns it in the slot format ("2:00 PM"), or null if it is not a
 * time. Accepts 2, 2pm, 2 pm, 2:00, 2:00 pm, 2.00PM and 24-hour 14:00. Without AM/PM, the
 * clinic's day decides: 9 to 11 are morning, 12 is noon and 1 to 8 are afternoon.
 */
export function parseTypedTime(text) {
  const clean = String(text || '').trim().toLowerCase().replace(/\s+/g, ' ')
  const match = /^(\d{1,2})(?:[:.](\d{2}))? ?(a\.?m\.?|p\.?m\.?|a|p)?$/.exec(clean)
  if (!match) return null

  let hour = Number(match[1])
  const minute = Number(match[2] || 0)
  const meridiem = match[3] ? match[3][0] : ''

  if (minute > 59) return null

  if (meridiem) {
    if (hour < 1 || hour > 12) return null
    if (meridiem === 'a') hour = hour === 12 ? 0 : hour
    else hour = hour === 12 ? 12 : hour + 12
  } else if (hour > 23) {
    return null
  } else if (hour >= 1 && hour <= 8) {
    hour += 12 // "2" at a clinic means 2 PM
  }

  const suffix = hour >= 12 ? 'PM' : 'AM'
  const shown = hour % 12 === 0 ? 12 : hour % 12
  return `${shown}:${pad(minute)} ${suffix}`
}
